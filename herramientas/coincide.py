#!/usr/bin/env python3
"""coincide.py · ¿dan GCC y gdb lo mismo que lo guardado?

Compara lo que acaban de generar GCC y gdb (trazas y comprobaciones, en el árbol de trabajo) con
lo guardado en el repositorio (HEAD). Los números se comparan con una tolerancia relativa de 1e-6,
por si una función de coma flotante da otras últimas cifras en otra máquina. Todo lo demás
(textos, direcciones, bytes, lo que escribe el programa) tiene que coincidir exactamente.

Las líneas de las comprobaciones que empiezan por «~» son medidas que cambian en cada ejecución
(tiempos): se guardan como referencia, pero no se comparan.

En las trazas, lo que guarda una variable antes de llegar a su declaración tampoco se compara: son
restos que dejó en la pila el código que se ejecutó antes (el arranque del programa, malloc,
printf…), y una parte depende de la máquina aunque la biblioteca de C sea la misma. Su dirección,
su tipo y su tamaño sí se comparan. Una variable no ha llegado a su declaración si su marco aún no
ha pasado de esa línea (los argumentos tienen valor desde el principio).

En el marco palabra a palabra (capítulo 20) tampoco se comparan las palabras que no son de nadie
(restos), ni la dirección de vuelta de main, que va a la biblioteca de C.

Tampoco se compara el nombre del objeto temporal (/tmp/ccXXXXXX.o) que citan los errores del enlazador.

Uso:  python3 herramientas/coincide.py        (sale con 1 si algo no coincide)
"""
import json
import pathlib
import re
import subprocess
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
CARPETAS = ["datos/trazas", "datos/ensamblador", "datos/gdb", "datos/vigilancia", "datos/pruebas", "datos/rendimiento", "comprobaciones", "lab/avisos"]
NUMERO = re.compile(r"[-+]?(?:\d+\.\d*|\.\d+|\d+)(?:[eE][-+]?\d+)?")
REL, ABS = 1e-6, 1e-12


def guardado(ruta):
    """El archivo tal como está en HEAD (None si no estaba)."""
    r = subprocess.run(["git", "show", f"HEAD:{ruta}"], cwd=RAIZ, capture_output=True)
    return r.stdout if r.returncode == 0 else None


def cerca(a, b):
    x, y = float(a), float(b)
    if x == y:
        return True
    return abs(x - y) <= max(ABS, REL * max(abs(x), abs(y)))


def textos(a, b):
    """Dos textos iguales salvo, quizá, en las últimas cifras de sus números."""
    if a == b:
        return True
    pa, pb = NUMERO.split(a), NUMERO.split(b)
    na, nb = NUMERO.findall(a), NUMERO.findall(b)
    return pa == pb and len(na) == len(nb) and all(cerca(x, y) for x, y in zip(na, nb))


def sin_medidas(t):
    """El texto sin las líneas de medidas («~ …»), que cambian en cada ejecución."""
    return "".join(l for l in t.splitlines(keepends=True) if not l.startswith("~"))


CONTENIDO = ("bytes", "valor", "exacto", "elementos", "campos", "texto", "cadena", "zona")


TEMPORAL = re.compile(r"/tmp/cc\w+\.o")


def sin_medidas_json(t):
    """Lo mismo dentro de un JSON: la salida de un programa del capítulo 25 lleva sus medidas de tiempo."""
    if isinstance(t, str):
        return sin_medidas(t)
    if isinstance(t, dict):
        # el resumen de Cachegrind cuenta también la biblioteca de C, que elige sus versiones de memcpy,
        # strlen… según el procesador: no se compara (las cuentas de las líneas del programa, sí)
        return {k: sin_medidas_json(v) for k, v in t.items() if not (k == "resumen" and "lineas" in t and "campos" in t)}
    if isinstance(t, list):
        return [sin_medidas_json(v) for v in t]
    return t


def sin_temporales(traza):
    """Los errores del enlazador citan el objeto temporal que creó GCC (/tmp/ccXXXXXX.o), con un nombre al
    azar en cada compilación: ese nombre no se compara."""
    c = traza.get("compilacion", {})
    if "mensajes" in c:
        c["mensajes"] = TEMPORAL.sub("/tmp/ccXXXXXX.o", c["mensajes"])
    return traza


PROCESO = re.compile(r"\(process \d+\)|==\d+==")
VALGRIND = re.compile(r"(==(?:\d+|N)==\s+Address) 0x[0-9a-f]+(?= is )")


def sin_procesos(t):
    """gdb dice el número de proceso del programa («[Inferior 1 (process 1291) exited normally]»), y ASan y
    Valgrind lo ponen delante de sus líneas («==1291==»). Cambia en cada ejecución: no se compara."""
    if isinstance(t, str):
        t = PROCESO.sub(lambda m: "(process N)" if m.group(0).startswith("(") else "==N==", t)
        # Valgrind coloca los bloques del montón donde puede, y no siempre en el mismo sitio en el CI
        t = VALGRIND.sub(r"\1 0x…", t)
        # el BuildId del ejecutable, que ASan escribe en la pila, depende de cómo se ha compilado
        return re.sub(r"\(BuildId: [0-9a-f]+\)", "(BuildId: …)", t)
    if isinstance(t, dict):
        return {k: sin_procesos(v) for k, v in t.items()}
    if isinstance(t, list):
        return [sin_procesos(v) for v in t]
    return t


def sin_restos(traza):
    """La traza sin el contenido de las variables que aún no han llegado a su declaración."""
    for paso in traza.get("pasos", []):
        for marco in paso.get("pila", []):
            for v in marco.get("variables", []):
                if not v.get("argumento") and v.get("linea", 0) >= marco.get("linea", 0):
                    for k in CONTENIDO:
                        if k in v:
                            v[k] = "(restos de antes)"
            # el marco por dentro (capítulo 20): las palabras de las variables se comparan en las variables;
            # las que no son de nadie son restos; la vuelta de main va a la biblioteca de C, cargada
            # donde la ponga el sistema
            for w in marco.get("palabras", []):
                if w.get("papel") in ("libre", "variables") or (w.get("papel") == "vuelta" and w.get("a", {}).get("biblioteca")):
                    w["bytes"] = w["valor"] = "(no se compara)"
    return traza


def valores(a, b):
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(valores(a[k], b[k]) for k in a)
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(valores(x, y) for x, y in zip(a, b))
    if isinstance(a, str) and isinstance(b, str):
        return textos(a, b)
    if isinstance(a, (int, float)) and isinstance(b, (int, float)) and not isinstance(a, bool):
        return cerca(a, b)
    return a == b


def main():
    malos = []
    for carpeta in CARPETAS:
        # lo que hay ahora y lo que había guardado
        ahora = {p.relative_to(RAIZ).as_posix() for p in (RAIZ / carpeta).rglob("*") if p.is_file()}
        r = subprocess.run(["git", "ls-tree", "-r", "--name-only", "HEAD", carpeta], cwd=RAIZ, capture_output=True, text=True)
        antes = set(r.stdout.split())
        for ruta in sorted(ahora | antes):
            if ruta.endswith(".gitkeep"):
                continue
            nuevo = (RAIZ / ruta).read_bytes() if ruta in ahora else None
            viejo = guardado(ruta) if ruta in antes else None
            if nuevo is None or viejo is None:
                malos.append(ruta + (" (nuevo)" if viejo is None else " (ya no se genera)"))
                continue
            if nuevo == viejo:
                continue
            if ruta.endswith(".json"):
                ok = valores(sin_medidas_json(sin_procesos(sin_temporales(json.loads(viejo)))),
                             sin_medidas_json(sin_procesos(sin_temporales(json.loads(nuevo)))))
                if not ok and ruta.startswith("datos/trazas/"):
                    ok = valores(sin_restos(sin_temporales(json.loads(viejo))), sin_restos(sin_temporales(json.loads(nuevo))))
                    if ok:
                        print(f"{ruta}: cambian solo los restos de antes de alguna declaración")
                        continue
            elif ruta.endswith(".txt"):
                ok = textos(sin_procesos(sin_medidas(viejo.decode("utf-8"))), sin_procesos(sin_medidas(nuevo.decode("utf-8"))))
            else:
                ok = False
            if not ok:
                malos.append(ruta)
            else:
                print(f"{ruta}: cambian solo las últimas cifras (dentro de la tolerancia)")
    if malos:
        print("No coincide con lo guardado:")
        for m in malos:
            print("  " + m)
        sys.exit(1)
    print("Todo coincide con lo guardado.")


if __name__ == "__main__":
    main()
