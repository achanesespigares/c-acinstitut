"""rastro_gdb.py · se ejecuta DENTRO de gdb (gdb -batch -x rastro_gdb.py) y traza un programa de C.

Después de cada paso (cada línea del programa) guarda:
  - la línea que se va a ejecutar,
  - la pila: un marco por cada llamada del programa, y en cada marco sus variables, con su tipo,
    su tamaño, su dirección, sus bytes tal como están en la memoria y su valor,
  - el montón: los bloques que ha pedido el programa con malloc, calloc o realloc, y si se han liberado,
  - las variables globales y static, que no viven en la pila, con la sección del ejecutable en la que están,
  - lo que ha escrito el programa hasta ese momento.

Lo lee todo de la memoria del programa de verdad: no calcula nada.

Variables de entorno: RASTRO_FUENTE (nombre del .c), RASTRO_JSON (dónde guardar la traza),
RASTRO_SALIDA (archivo para lo que escribe el programa), RASTRO_ENTRADA (opcional, su entrada),
RASTRO_MAX (pasos como mucho, 2000 si no se dice), RASTRO_POR_DENTRO (1: cada marco, palabra a palabra,
con el rbp guardado, la dirección de vuelta y el canario; y la cabecera de cada bloque del montón).
"""
import decimal
import json
import math
import os
import re
import struct

import gdb

FUENTE = os.path.realpath(os.environ["RASTRO_FUENTE"])   # la ruta entera del .c
SALIDA = os.environ["RASTRO_SALIDA"]
ENTRADA = os.environ.get("RASTRO_ENTRADA")
MAX = int(os.environ.get("RASTRO_MAX", "2000"))
POR_DENTRO = os.environ.get("RASTRO_POR_DENTRO") == "1"
FUNCIONES_MEMORIA = ("malloc", "calloc", "realloc", "free")
FUNCIONES_ARCHIVO = ("fopen", "fclose")
NO_SON_DEL_PROGRAMA = ("programa", "programa.c", "salida.txt", "traza.json")

# Sin la información de depuración de la biblioteca de C, también en local: así gdb ve lo mismo
# aquí que en GitHub, donde no está instalada (ni FILE, ni el tipo de stdout, ni las líneas de libc).
for orden in ("set pagination off", "set confirm off", "set width 0", "set print pretty off",
              "set disable-randomization on", "set debuginfod enabled off",
              "set debug-file-directory /nonexistent/mirar-y-ver-c"):
    gdb.execute(orden)
# El entorno vacío: las direcciones de la pila dependen de las variables de entorno, y así salen iguales
gdb.execute("unset environment")


# ── el montón: se apuntan las llamadas a malloc, calloc, realloc y free del programa ────────────────
monton = {}        # dirección → {"tam", "vivo", "orden"}
abiertos = {}      # dirección de un FILE abierto con fopen → el nombre con que se abrió
cerrados = {}      # dirección de un FILE ya cerrado con fclose → el nombre que tenía
pendiente = {}     # dirección de vuelta → (función, argumentos)
eventos = []       # lo que ha pasado en el montón desde el último paso


def es_del_programa(sal):
    """¿Esta posición está en el programa (y no en la biblioteca de C)?"""
    return sal.symtab is not None and sal.symtab.fullname() == FUENTE


def registro(nombre):
    return int(gdb.parse_and_eval(f"(unsigned long) ${nombre}"))


class Llamada(gdb.Breakpoint):
    """En la instrucción call: guarda los argumentos (System V: rdi, rsi)."""
    def __init__(self, direccion, funcion, vuelta):
        super().__init__(f"*{direccion}", internal=True)
        self.funcion, self.vuelta = funcion, vuelta

    def stop(self):
        args = (registro("rdi"), registro("rsi"))
        if self.funcion == "fclose":
            nombre = abiertos.pop(args[0], None)
            if nombre is not None:
                cerrados[args[0]] = nombre
            eventos.append({"tipo": "fclose", "dir": args[0], "nombre": nombre})
            return False
        if self.funcion == "fopen":
            pendiente[self.vuelta] = ("fopen", (cadena_en(args[0]), cadena_en(args[1])))
            return False
        if self.funcion == "free":
            if args[0] in monton:
                monton[args[0]]["vivo"] = False
            eventos.append({"tipo": "free", "dir": args[0]})
        else:
            pendiente[self.vuelta] = (self.funcion, args)
        return False


class Vuelta(gdb.Breakpoint):
    """En la instrucción de después del call: rax tiene la dirección del bloque nuevo."""
    def __init__(self, direccion):
        super().__init__(f"*{direccion}", internal=True)
        self.direccion = direccion

    def stop(self):
        funcion, args = pendiente.pop(self.direccion, (None, None))
        if funcion is None:
            return False
        dir_ = registro("rax")
        if funcion == "fopen":
            ev = {"tipo": "fopen", "dir": dir_, "nombre": args[0], "modo": args[1]}
            if dir_:
                abiertos[dir_] = args[0]
                cerrados.pop(dir_, None)
            else:
                try:
                    ev["error"] = os.strerror(int(gdb.parse_and_eval("*((int *(*)(void)) __errno_location)()")))
                except gdb.error:
                    pass
            eventos.append(ev)
            return False
        tam = {"malloc": args[0], "calloc": args[0] * args[1], "realloc": args[1]}[funcion]
        if funcion == "realloc" and args[0] in monton and dir_ != 0:
            monton[args[0]]["vivo"] = False if dir_ != args[0] else monton[args[0]]["vivo"]
        if dir_ != 0:
            # si reutiliza la dirección de un bloque liberado, ocupa su puesto: los demás no se renumeran
            orden = monton[dir_]["orden"] if dir_ in monton else len(monton)
            monton[dir_] = {"tam": tam, "vivo": True, "orden": orden}
        eventos.append({"tipo": funcion, "dir": dir_, "tam": tam, "antes": args[0] if funcion == "realloc" else None})
        return False


def funciones_del_programa():
    texto = gdb.execute("info functions -n", to_string=True)
    nombres, dentro = [], False
    for linea in texto.splitlines():
        if linea.startswith("File "):
            nombre = linea[5:].rstrip(":")
            dentro = os.path.basename(nombre) == os.path.basename(FUENTE) and not nombre.startswith("..")
            continue
        m = re.match(r"\d+:\s+.*?\b(\w+)\s*\(", linea)
        if dentro and m:
            nombres.append(m.group(1))
    return nombres


ZONAS = []   # (desde, hasta, permisos, nombre) de «info proc mappings», leídas al arrancar el programa


def lee_zonas():
    ZONAS.clear()
    try:
        texto = gdb.execute("info proc mappings", to_string=True)
    except gdb.error:
        return
    for linea in texto.splitlines():
        partes = linea.split()
        if len(partes) >= 5 and partes[0].startswith("0x") and partes[1].startswith("0x"):
            permisos = next((x for x in partes[2:] if len(x) == 4 and x[0] in "r-" and x[1] in "w-"), None)
            if permisos:
                ZONAS.append((int(partes[0], 16), int(partes[1], 16), permisos, partes[-1] if not partes[-1].startswith("0x") and not partes[-1].isdigit() else ""))


SECCIONES = []   # (desde, hasta, nombre) de las secciones del ejecutable (.text, .rodata, .data, .bss…)


def lee_secciones():
    """Dónde ha quedado cada sección del ejecutable en la memoria («info files», solo las del programa)."""
    SECCIONES.clear()
    texto = gdb.execute("info files", to_string=True)
    for linea in texto.splitlines():
        m = re.match(r"\s*(0x[0-9a-f]+) - (0x[0-9a-f]+) is (\.\S+)$", linea)
        if m:
            SECCIONES.append((int(m.group(1), 16), int(m.group(2), 16), m.group(3)))


def seccion(direccion):
    for desde, hasta, nombre in SECCIONES:
        if desde <= direccion < hasta:
            return nombre
    return None


GLOBALES = []    # (símbolo, función) de las variables globales y static del programa (función: None si es global)


def busca_globales():
    """Las variables que no viven en la pila: las globales y las static de fuera de las funciones, y
    las static de dentro de una función (las de su bloque principal), en el orden en que se declaran."""
    GLOBALES.clear()
    bloque = gdb.selected_frame().block()
    vistos = set()
    for b in (bloque.global_block, bloque.static_block):
        for s in b:
            if s.is_variable and s.symtab is not None and s.symtab.fullname() == FUENTE and s.name not in vistos:
                vistos.add(s.name)
                GLOBALES.append((s, None))
    for nombre in funciones_del_programa():
        try:
            f = gdb.lookup_global_symbol(nombre) or gdb.lookup_static_symbol(nombre)
            b = gdb.block_for_pc(int(f.value().address))
        except (gdb.error, AttributeError):
            continue
        while b is not None and b.function is None:
            b = b.superblock
        if b is None:
            continue
        for s in b:
            if s.is_variable and s.addr_class == gdb.SYMBOL_LOC_STATIC:
                GLOBALES.append((s, nombre))
    GLOBALES.sort(key=lambda x: x[0].line)


def globales():
    out = []
    for s, funcion in GLOBALES:
        v = valor(s.value())
        v["nombre"], v["linea"] = s.name, s.line
        if funcion:
            v["funcion"] = funcion
        sec = seccion(v["dir"]) if v.get("dir") is not None else None
        if sec:
            v["seccion"] = sec
        out.append(v)
    return out


def zona(direccion):
    """«solo lectura» si la dirección cae en una zona del programa que no se puede escribir."""
    for desde, hasta, permisos, nombre in ZONAS:
        if desde <= direccion < hasta:
            return "solo lectura" if permisos[1] == "-" else None
    return None


def vigila_el_monton():
    for f in funciones_del_programa():
        lineas = gdb.execute(f"disassemble {f}", to_string=True).splitlines()
        instr = [l for l in lineas if re.match(r"\s*(=>)?\s*0x", l)]
        for i, l in enumerate(instr):
            m = re.search(r"call\s+0x[0-9a-f]+ <(\w+)(@plt)?>", l)
            if m and m.group(1) in FUNCIONES_MEMORIA + FUNCIONES_ARCHIVO and i + 1 < len(instr):
                d = re.search(r"0x[0-9a-f]+", l).group(0)
                v = re.search(r"0x[0-9a-f]+", instr[i + 1]).group(0)
                Llamada(d, m.group(1), int(v, 16))
                if m.group(1) not in ("free", "fclose"):
                    Vuelta(int(v, 16))


CANARIO = {}   # función → dónde guarda el canario, relativo a rbp (GCC: mov %fs:0x28,%rax; mov %rax,-0x8(%rbp))
def busca_canarios():
    for f in funciones_del_programa():
        instr = [l for l in gdb.execute(f"disassemble {f}", to_string=True).splitlines() if re.match(r"\s*(=>)?\s*0x", l)]
        for i, l in enumerate(instr[:-1]):
            if "%fs:0x28,%rax" in l and "mov" in l:
                m = re.search(r"mov\s+%rax,(-?0x[0-9a-f]+)\(%rbp\)", instr[i + 1])
                if m:
                    CANARIO[f] = int(m.group(1), 16)
                break


def a_donde(pc):
    """Adónde lleva una dirección de vuelta: la función y la línea del programa, o el nombre en la biblioteca."""
    sal = gdb.find_pc_line(pc - 1)       # pc - 1: la instrucción call, que es de la línea que llamó
    bloque = gdb.block_for_pc(pc)
    while bloque is not None and bloque.function is None:
        bloque = bloque.superblock
    if es_del_programa(sal) and bloque is not None:
        return {"funcion": bloque.function.name, "linea": sal.line}
    # sin la información de depuración de libc, gdb no sabe el nombre de la función: solo la biblioteca
    return {"biblioteca": os.path.basename(gdb.solib_name(pc) or "") or None}


def por_dentro(f, variables):
    """El marco palabra a palabra (8 bytes), de la dirección más baja a rbp + 16: qué variable ocupa
    cada palabra, el canario, el rbp guardado de quien llamó y la dirección de vuelta."""
    rbp, rsp = int(f.read_register("rbp")), int(f.read_register("rsp"))
    bajo = min([rsp] + [v["dir"] for v in variables if v.get("dir")]) & ~7
    canario = CANARIO.get(f.name())
    out = []
    for d in range(bajo, rbp + 16, 8):
        p = {"dir": d, "desp": d - rbp}
        if d == rbp:
            p["papel"], p["bytes"] = "rbp", bytes_de(d, 8)
            p["valor"] = int.from_bytes(bytes.fromhex(p["bytes"]), "little")
        elif d == rbp + 8:
            p["papel"], p["bytes"] = "vuelta", bytes_de(d, 8)
            p["valor"] = int.from_bytes(bytes.fromhex(p["bytes"]), "little")
            p["a"] = a_donde(p["valor"])
        elif canario is not None and d == rbp + canario:
            # el canario es distinto en cada ejecución: solo se guarda su primer byte, que glibc pone a cero
            p["papel"], p["bytes"] = "canario", bytes_de(d, 1) + "??" * 7
        else:
            duenos = [v["nombre"] for v in variables if v.get("dir") and v["dir"] < d + 8 and v["dir"] + v["tam"] > d]
            p["papel"] = "variables" if duenos else "libre"
            p["bytes"] = bytes_de(d, 8)
            if duenos:
                p["nombres"] = duenos
        out.append(p)
    return out


def cabecera(d, vivo):
    """Lo que glibc guarda en los 8 bytes de antes de un bloque: el tamaño del trozo y tres banderas
    (P: el trozo de antes está en uso; M: viene de mmap; A: no es de la arena principal). Si está
    libre en la tcache, sus primeros 8 bytes apuntan al siguiente libre, cifrados con (dir >> 12)."""
    try:
        c = int.from_bytes(gdb.selected_inferior().read_memory(d - 8, 8).tobytes(), "little")
    except gdb.MemoryError:
        return None
    out = {"bytes": c.to_bytes(8, "little").hex(), "trozo": c & ~7, "banderas": c & 7}
    if not vivo and not c & 2:
        crudo = int.from_bytes(gdb.selected_inferior().read_memory(d, 8).tobytes(), "little")
        out["sig_libre"] = crudo ^ (d >> 12)
    return out


def corto(x, tam):
    """El número más corto que, escrito así, vuelve a dar los mismos bytes en su tipo (float o double)."""
    if not math.isfinite(x):
        return repr(x)
    if tam == 8:
        return repr(x)
    formato = "<f"
    objetivo = struct.pack(formato, x)
    for cifras in range(1, 18):
        texto = f"{x:.{cifras}g}"
        if struct.pack(formato, float(texto)) == objetivo:
            return repr(float(texto))
    return repr(x)


# ── las variables, leídas de la memoria ─────────────────────────────────────────────────────────────
def bytes_de(direccion, tam):
    return gdb.selected_inferior().read_memory(direccion, tam).tobytes().hex()


def cadena_en(direccion):
    """El texto (char *) que hay en una dirección del programa, hasta su cero."""
    if not direccion:
        return None
    try:
        crudo = bytes(gdb.selected_inferior().read_memory(direccion, 256))
        return crudo.split(b"\0")[0].decode("utf-8", "replace")
    except gdb.MemoryError:
        return None


def trozo(desde, hasta):
    """Los bytes entre dos punteros del FILE (lo que espera en el búfer), como texto."""
    desde, hasta = int(desde), int(hasta)
    if not desde or hasta <= desde:
        return ""
    n = min(hasta - desde, 512)
    crudo = bytes(gdb.selected_inferior().read_memory(desde, n))
    try:
        texto = crudo.decode("utf-8")
        if not any(ord(c) < 32 and c not in "\n\t" for c in texto):
            return texto
    except UnicodeDecodeError:
        pass
    return {"bytes": crudo.hex()}   # no es texto (un fwrite de un struct): sus bytes


def estado_archivo(v, direccion):
    """Un FILE * abierto con fopen: a qué archivo va, por dónde va en él y qué espera en su búfer.
    Lo lee del propio FILE (struct _IO_FILE, que el programa trae en su información de depuración)
    y de /proc: el nombre del archivo detrás del descriptor y su posición."""
    if direccion in cerrados:
        return {"nombre": os.path.basename(cerrados[direccion] or "?"), "cerrado": True}
    out = {"nombre": os.path.basename(abiertos[direccion] or "?")}
    try:
        f = v.dereference()
        fd = int(f["_fileno"])
        flags = int(f["_flags"])
        out["fd"] = fd
        out["escribir"] = trozo(f["_IO_write_base"], f["_IO_write_ptr"])
        out["leer"] = trozo(f["_IO_read_ptr"], f["_IO_read_end"])
        out["fin"] = bool(flags & 0x10)      # _IO_EOF_SEEN: una lectura ya llegó al final
        pid = gdb.selected_inferior().pid
        with open(f"/proc/{pid}/fdinfo/{fd}") as info:
            out["posicion"] = int(info.read().split("pos:")[1].split()[0])
    except (gdb.error, gdb.MemoryError, OSError, IndexError, ValueError):
        pass
    return out


def archivos_de_la_carpeta():
    """Los archivos que hay en la carpeta del programa (los que crea o lee), con lo que tienen dentro."""
    out = []
    for nombre in sorted(os.listdir(".")):
        if nombre in NO_SON_DEL_PROGRAMA or not os.path.isfile(nombre):
            continue
        with open(nombre, "rb") as a:
            datos = a.read(4097)
        x = {"nombre": nombre, "tam": os.path.getsize(nombre)}
        try:
            texto = datos[:4096].decode("utf-8")
            if "\0" in texto:
                raise UnicodeDecodeError("utf-8", b"", 0, 1, "nulo")
            x["texto"] = texto
        except UnicodeDecodeError:
            x["bytes"] = datos[:256].hex()
        out.append(x)
    return out


def valor(v, profundidad=0):
    """Un valor de gdb como un diccionario: tipo, tamaño, dirección, bytes, valor y sus partes."""
    t = v.type.strip_typedefs()
    d = {"tipo": str(v.type), "tam": t.sizeof}
    try:
        d["dir"] = int(v.address) if v.address is not None else None
    except gdb.error:
        d["dir"] = None
    if d["dir"] is not None and t.sizeof:
        d["bytes"] = bytes_de(d["dir"], t.sizeof)
    codigo = t.code
    if codigo == gdb.TYPE_CODE_ARRAY:
        n = t.sizeof // t.target().sizeof if t.target().sizeof else 0
        d["clase"] = "array"
        d["elementos"] = [valor(v[i], profundidad + 1) for i in range(min(n, 64))]
        if t.target().strip_typedefs().code == gdb.TYPE_CODE_INT and t.target().sizeof == 1:
            d["texto"] = bytes.fromhex(d.get("bytes", "")).split(b"\0")[0].decode("utf-8", "replace")
    elif codigo in (gdb.TYPE_CODE_STRUCT, gdb.TYPE_CODE_UNION):
        d["clase"] = "struct" if codigo == gdb.TYPE_CODE_STRUCT else "union"
        d["campos"] = []
        for campo in t.fields():
            c = valor(v[campo.name], profundidad + 1)
            c["nombre"], c["desplazamiento"] = campo.name, campo.bitpos // 8
            d["campos"].append(c)
    elif codigo == gdb.TYPE_CODE_PTR:
        d["clase"] = "puntero"
        d["valor"] = int(v)
        d["apunta_a"] = str(t.target())
        d["tam_destino"] = t.target().strip_typedefs().sizeof if t.target().strip_typedefs().code != gdb.TYPE_CODE_VOID else 0
        destino = t.target().strip_typedefs()
        if d["valor"] and destino.code == gdb.TYPE_CODE_INT and destino.sizeof == 1:
            # un char *: el texto al que apunta, hasta su cero (como mucho, 64 bytes)
            try:
                crudo = bytes(gdb.selected_inferior().read_memory(d["valor"], 64))
                d["cadena"] = crudo.split(b"\0")[0].decode("utf-8", "replace")
            except gdb.MemoryError:
                pass
        if d["valor"] and (d["valor"] in abiertos or d["valor"] in cerrados):
            d["archivo"] = estado_archivo(v, d["valor"])
        if d["valor"] and destino.code == gdb.TYPE_CODE_FUNC:
            # un puntero a función: el nombre de la función a la que apunta
            d["tam_destino"] = 0
            bloque = gdb.block_for_pc(d["valor"])
            if bloque is not None and bloque.function is not None:
                d["funcion"] = bloque.function.name
        if d["valor"]:
            z = zona(d["valor"])
            if z:
                d["zona"] = z
            # en los programas con variables globales, también la sección del ejecutable a la que apunta
            if GLOBALES:
                sec = seccion(d["valor"])
                if sec:
                    d["seccion"] = sec
    elif codigo == gdb.TYPE_CODE_FLT:
        d["clase"] = "real"
        crudo = bytes.fromhex(d["bytes"]) if "bytes" in d else None
        if crudo and t.sizeof in (4, 8):
            x = struct.unpack("<f" if t.sizeof == 4 else "<d", crudo)[0]
            d["valor"] = corto(x, t.sizeof)
            if math.isfinite(x):
                d["exacto"] = format(decimal.Decimal(x), "f")   # el número que guardan de verdad esos bytes
        else:
            d["valor"] = str(v)
    elif codigo == gdb.TYPE_CODE_BOOL:
        d["clase"] = "bool"
        d["valor"] = "true" if int(v) else "false"
    elif codigo in (gdb.TYPE_CODE_INT, gdb.TYPE_CODE_CHAR, gdb.TYPE_CODE_ENUM):
        d["clase"] = "char" if t.sizeof == 1 and "char" in str(t) else "entero"
        d["valor"] = int(v)
    else:
        d["clase"] = "otro"
        d["valor"] = str(v)
    return d


def marcos():
    """La pila del programa, de la llamada más reciente a main."""
    out, f = [], gdb.newest_frame()
    while f is not None:
        sal = f.find_sal()
        if not es_del_programa(sal):
            f = f.older()
            continue
        try:
            bloque = f.block()
        except RuntimeError:
            f = f.older()
            continue
        variables, vistos = [], set()
        while bloque is not None:
            for s in bloque:
                if (s.is_variable or s.is_argument) and s.name not in vistos and s.addr_class != gdb.SYMBOL_LOC_STATIC:
                    vistos.add(s.name)
                    var = valor(s.value(f))
                    var["nombre"], var["linea"] = s.name, s.line
                    var["argumento"] = s.is_argument
                    variables.append(var)
            if bloque.function is not None:
                break
            bloque = bloque.superblock
        # los argumentos primero, y después las variables en el orden en que se declaran
        variables.sort(key=lambda x: (not x["argumento"], x["linea"]))
        marco = {"funcion": f.name(), "linea": sal.line, "variables": variables,
                 "marco": int(f.read_register("rbp"))}
        if POR_DENTRO:
            marco["palabras"] = por_dentro(f, variables)
        # si quien la llamó es la biblioteca de C (qsort, bsearch…), qué función del programa la llamó a ella
        g, biblioteca = f.older(), None
        while g is not None and not es_del_programa(g.find_sal()):
            biblioteca = g.name()
            g = g.older()
        if biblioteca and g is not None:
            marco["desde"] = biblioteca
        out.append(marco)
        f = f.older()
    return out


def bloques_del_monton(pila, glob=()):
    """Los bloques del montón, con el tipo de lo que hay dentro si algún puntero los señala: desde la
    pila o desde otro bloque (en una lista, cada nodo dice el tipo del siguiente). Se repite hasta
    que no aparece ningún tipo nuevo."""
    tipos = {}

    def busca(var):
        if var.get("clase") == "puntero" and var["valor"] in monton and var["tam_destino"]:
            tipos.setdefault(var["valor"], var["apunta_a"])
        for parte in var.get("elementos", []) + var.get("campos", []):
            busca(parte)

    for m in pila:
        for var in m["variables"]:
            busca(var)
    for var in glob:
        busca(var)
    leidos = {}
    while True:
        nuevos = [d for d in tipos if d not in leidos and monton[d]["vivo"]]
        if not nuevos:
            break
        for d in nuevos:
            leidos[d] = None
            try:
                tipo = gdb.parse_and_eval(f"({tipos[d]} *) {d}").type.target()
                n = monton[d]["tam"] // tipo.sizeof
                p = gdb.Value(d).cast(tipo.pointer())
                leidos[d] = (str(tipo), [valor(p[i]) for i in range(min(n, 64))])
            except gdb.error:
                continue
            for e in leidos[d][1]:
                busca(e)
    out = []
    for d, b in sorted(monton.items(), key=lambda x: x[1]["orden"]):
        bloque = {"dir": d, "tam": b["tam"], "vivo": b["vivo"]}
        if POR_DENTRO:
            c = cabecera(d, b["vivo"])
            if c:
                bloque["cabecera"] = c
        if b["vivo"]:
            bloque["bytes"] = bytes_de(d, b["tam"])
            if leidos.get(d):
                bloque["tipo"], bloque["elementos"] = leidos[d]
        out.append(bloque)
    return out


# ── el recorrido ────────────────────────────────────────────────────────────────────────────────────
gdb.execute("break main", to_string=True)
redir = f" < {ENTRADA}" if ENTRADA else " < /dev/null"
gdb.execute(f"run{redir} > {SALIDA} 2>&1", to_string=True)
vigila_el_monton()
if POR_DENTRO:
    busca_canarios()
lee_zonas()
lee_secciones()
busca_globales()
# una parada en cada función del programa: así gdb también se para en las que llama la biblioteca de C
# (el comparador que recibe qsort), que «step» se saltaría junto con la función de la biblioteca
for nombre in funciones_del_programa():
    if nombre != "main":
        gdb.Breakpoint(nombre, internal=True)
# lo que escribe el programa, sin esperar a que se llene el búfer: así se sabe qué escribe cada línea
gdb.execute("call (int) setvbuf(*(void **) &stdout, (char *) 0, 2, 0)", to_string=True)

def ultima_linea(f):
    """La línea de la llave de cierre de la función del marco f."""
    bloque = f.block()
    while bloque.function is None:
        bloque = bloque.superblock
    return gdb.find_pc_line(bloque.end - 1).line


def vivo():
    return gdb.selected_inferior().pid != 0


senales = []      # una señal que para el programa (SIGSEGV, SIGFPE, SIGABRT…)


def al_parar(evento):
    if isinstance(evento, gdb.SignalEvent):
        senales.append(evento.stop_signal)


gdb.events.stop.connect(al_parar)
pasos, escrito_antes, vuelta, senal = [], "", None, None
while len(pasos) < MAX and vivo():
    f = gdb.selected_frame()
    sal = f.find_sal()
    funcion = f.function()
    # la parada en la llave de apertura de main (antes de su primera línea) no es un paso del programa
    if es_del_programa(sal) and not (funcion is not None and sal.line == funcion.line):
        pila = marcos()
        glob = globales() if GLOBALES else []
        with open(SALIDA, "rb") as s:
            escrito = s.read().decode("utf-8", "replace")
        paso = {"linea": sal.line, "pila": pila, "monton": bloques_del_monton(pila, glob),
                "escribe": escrito[len(escrito_antes):], "eventos": eventos[:]}
        if glob:
            paso["globales"] = glob
        archivos = archivos_de_la_carpeta()
        if archivos:
            paso["archivos"] = archivos
        if vuelta:
            paso["vuelve"] = vuelta
            vuelta = None
        pasos.append(paso)
        escrito_antes = escrito
        eventos.clear()
    try:
        # en la llave de cierre de una función que no es main: finish, para saber qué devuelve
        if es_del_programa(sal) and f.name() != "main" and sal.line == ultima_linea(f):
            nombre, tipo = f.name(), f.function().type.target()
            texto = gdb.execute("finish", to_string=True)
            vuelta = {"funcion": nombre, "tipo": str(tipo)}
            if tipo.code != gdb.TYPE_CODE_VOID:
                vuelta["valor"] = valor(gdb.history(0))
            if vivo() and gdb.selected_frame().pc() != gdb.selected_frame().find_sal().pc:
                texto = gdb.execute("step", to_string=True)   # el resto de la línea que llamó
        else:
            texto = gdb.execute("step", to_string=True)
    except gdb.error as e:
        print("rastro: se para:", e)
        break
    if senales:
        senal = {"senal": senales[0]}
        if vivo():
            sal = gdb.selected_frame().find_sal()
            senal["linea"] = sal.line if es_del_programa(sal) else None
        break
    # fuera del programa (en la biblioteca de C): se sale hasta volver, y se termina la línea
    fuera = False
    while vivo():
        sal = gdb.selected_frame().find_sal()
        if es_del_programa(sal):
            break
        fuera = True
        try:
            gdb.execute("finish", to_string=True)
        except gdb.error:
            gdb.execute("continue", to_string=True)
            break
    if fuera and vivo() and gdb.selected_frame().pc() != gdb.selected_frame().find_sal().pc:
        try:
            gdb.execute("step", to_string=True)
        except gdb.error:
            break

codigo_salida = None
if senal and vivo():
    gdb.execute("kill", to_string=True)
try:
    codigo_salida = int(gdb.parse_and_eval("$_exitcode"))
except (gdb.error, TypeError):
    pass
with open(SALIDA, "rb") as s:
    final = s.read().decode("utf-8", "replace")
with open(os.environ["RASTRO_JSON"], "w", encoding="utf-8") as j:
    fin = {"pasos": pasos, "salida": final, "codigo_salida": codigo_salida, "senal": senal,
           "cortado": len(pasos) >= MAX, "archivos": archivos_de_la_carpeta()}
    if GLOBALES:
        # dónde están las secciones principales del ejecutable, para el mapa de la memoria
        fin["secciones"] = [{"nombre": n, "desde": a, "hasta": b} for a, b, n in SECCIONES if n in (".text", ".rodata", ".data", ".bss")]
    json.dump(fin, j, ensure_ascii=False)
