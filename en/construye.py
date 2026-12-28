"""construye.py · monta el libro en inglés en en/_obra y, con --web, lo construye con MyST en /en.

    python3 en/construye.py                    capítulos, visualizadores, laboratorio y datos (sin web)
    python3 en/construye.py --web              además, la web en en/_obra/_build/html, lista para copiar a /en
    python3 en/construye.py --graba [14 15…]   vuelve a compilar y a ejecutar los programas en inglés (los de los capítulos, los de
                                               comprobaciones/ y los de lab/avisos/) y guarda lo que dicen GCC, gdb y los demás:
                                               las trazas y lo demás que leen los visualizadores, en en/datos; las comprobaciones,
                                               en en/checks; los avisos, en en/lab/avisos
    python3 en/construye.py --comprobar        lo mismo, sin guardar nada: se para si algo no coincide con lo guardado

Los programas en inglés son los del español con otros nombres (codigo.py). Los graban las mismas herramientas (herramientas/*.py),
con el archivo program.c en lugar de programa.c. La carpeta es /tmp/mirar-y-ver-en, una letra más larga, para que la ruta mida lo
mismo y las direcciones de la pila sean las del libro en español. Lo grabado se guarda en el repositorio: al publicar no hace falta GCC.
Para grabar hacen falta GCC 15, gdb, strace, valgrind, Python 3 y Rust 1.97 (si no es el que hay, se busca en ~/.rustup).
"""
import json, os, re, shutil, subprocess, sys
from pathlib import Path

EN = Path(__file__).resolve().parent
sys.path.insert(0, str(EN))
import codigo  # noqa: E402

RAIZ, OBRA = EN.parent, EN / "_obra"
GRABA = OBRA / "graba"
WIDGETS = [f"widgets/{n}.mjs" for n in ("traza-c", "ensamblador", "gdb", "vigilancia", "pruebas", "rendimiento", "laboratorio", "rutas")]
GRABADO = ("trazas", "ensamblador", "gdb", "vigilancia", "pruebas", "rendimiento")
RESTOS = ("bytes", "valor", "texto", "cadena", "zona")
TITULO_A_FONDO = 'content:"A fondo"', 'content:"In depth"'

# lo que cambia en cada herramienta: el nombre del programa, la carpeta y las frases que quedan en las comprobaciones
PROGRAMA = [("programa.c", "program.c"), ('"programa"', '"program"'), ("./programa", "./program"), ("programa.gcda", "program.gcda")]
CARPETA = [("mirar-y-ver-c", "mirar-y-ver-en")]
CAMBIOS = {
    "trazar.py": PROGRAMA + CARPETA + [("RUTA / pathlib.Path(l).name", 'RUTA / pathlib.Path(l).name.replace("27-tu-malloc", "27-your-malloc")')], "ensamblar.py": PROGRAMA, "depurar.py": PROGRAMA, "vigilar.py": PROGRAMA, "medir.py": PROGRAMA,
    "probar.py": PROGRAMA, "avisos.py": [], "extraer.py": [], "coincide.py": [], "rastro_gdb.py": PROGRAMA + CARPETA,
    "sesion_gdb.py": [("programa.c", "program.c"), ("./programa", "./program")] + CARPETA,
    "comprobar.py": PROGRAMA + [("(código de salida", "(exit code"), ("(señal", "(signal"), ("(no compila)", "(does not compile)")],
}
# comprobaciones/13-arboles-g.c → en/checks/13-trees-g.c: el nombre del capítulo en inglés
CAPITULOS = {n[:2]: n for n in ("01-compiling", "02-variables", "03-expressions", "04-deciding-and-repeating", "05-functions", "06-pointers",
                                "07-arrays", "08-strings", "09-struct", "10-malloc", "11-linked-lists", "12-stacks-and-queues", "13-trees",
                                "14-hash-tables", "15-qsort", "16-files", "17-executable", "18-bits", "19-undefined-behavior",
                                "20-stack-and-heap", "21-optimizer", "22-gdb", "23-sanitizers", "24-testing", "25-performance",
                                "26-words", "27-your-malloc")}


def corre(*a, **k):
    subprocess.run([str(x) for x in a], check=True, **k)


def traduce(archivos, tabla="{}.txt"):
    corre(sys.executable, EN / "traduce.py", *[x for f in archivos for x in (RAIZ / f, EN / "textos" / tabla.format(Path(f).name), OBRA / f)])


def en_ingles(nombre):
    """El nombre de un archivo de una comprobación: 13-arboles-g.c → 13-trees-g.c."""
    m = re.match(r"(\d\d)-.*-([a-z]\d*\..+)$", nombre)
    return f"{CAPITULOS[m.group(1)]}-{m.group(2)}"


def archivo_en(nombre):
    """El nombre de un archivo que lee un programa: notas.txt → grades.txt."""
    tab = codigo.tabla(None)
    return tab.get(f'"{nombre}"', f'"{nombre}"')[1:-1] if f'"{nombre}"' in tab else codigo.traduce(nombre)


def monta():
    """El libro en inglés en en/_obra: capítulos, estilo, visualizadores, laboratorio y datos."""
    shutil.copytree(EN / "chapters", OBRA / "chapters")
    for f in ("index.md", "myst.yml"):
        shutil.copy(EN / f, OBRA / f)
    shutil.copytree(EN / "datos", OBRA / "datos")
    shutil.copytree(RAIZ / "estilo", OBRA / "estilo")
    css = OBRA / "estilo" / "ac-institut.css"
    texto = css.read_text(encoding="utf-8")
    if texto.count(TITULO_A_FONDO[0]) != 1:
        raise SystemExit("estilo/ac-institut.css: ya no está la cápsula «A fondo»")
    css.write_text(texto.replace(*TITULO_A_FONDO) + (EN / "estilo-en.css").read_text(encoding="utf-8"), encoding="utf-8")
    (OBRA / "node_modules").symlink_to(RAIZ / "node_modules")
    shutil.copy(RAIZ / "package.json", OBRA)
    # los visualizadores y el intérprete del laboratorio (los módulos sin tabla no tienen frases)
    traduce(WIDGETS)
    modulos = sorted(f"lab/c/{p.name}" for p in (RAIZ / "lab" / "c").glob("*.mjs"))
    con_tabla = [m for m in modulos if (EN / "textos" / (Path(m).name + ".txt")).exists()]
    traduce(con_tabla)
    for m in set(modulos) - set(con_tabla):
        shutil.copy(RAIZ / m, OBRA / m)
    shutil.copytree(RAIZ / "lab" / "vendor", OBRA / "lab" / "vendor")
    # el laboratorio carga el visualizador desde /lab/, porque MyST publica los widgets con un nombre con hash
    shutil.copy(OBRA / "widgets" / "traza-c.mjs", OBRA / "lab" / "traza-c.mjs")
    shutil.copy(EN / "lab" / "conformidad.json", OBRA / "lab")                  # lo escribe en/comprobaciones/conformidad.py


def web():
    corre(RAIZ / "node_modules" / ".bin" / "myst", "build", "--html", cwd=OBRA, env={**os.environ, "BASE_URL": "/en"})
    html = OBRA / "_build" / "html"
    shutil.copytree(OBRA / "datos", html / "datos")
    shutil.copytree(OBRA / "lab", html / "lab")
    # todo lo que piden los visualizadores y el laboratorio tiene que estar en la web
    pide = {(c.name, a) for c in (EN / "chapters").glob("*.md") for a in re.findall(r'"archivo":"([^"]+)"', c.read_text(encoding="utf-8"))}
    pide |= {("lab.md", f"datos/trazas/{i}.json") for i in json.loads((EN / "lab" / "conformidad.json").read_text(encoding="utf-8"))["coincide"]}
    pide |= {(m.name, f"lab/c/{x}") for m in (html / "lab" / "c").glob("*.mjs") for x in re.findall(r'from "\./([\w-]+\.mjs)"', m.read_text(encoding="utf-8"))}
    # y las soluciones que enlazan los capítulos, en el repositorio
    rutas = {(c.name, a) for c in (EN / "chapters").glob("*.md")
             for a in re.findall(r"github\.com/achanesespigares/c-acinstitut/blob/main/([^)#]+)", c.read_text(encoding="utf-8"))}
    rotos = [f"{c}: {a}" for c, a in sorted(pide) if not (html / a).exists()] + [f"{c}: {a}" for c, a in sorted(rutas) if not (RAIZ / a).exists()]
    if rotos:
        raise SystemExit("archivos que no están: " + ", ".join(rotos))


def monta_graba(solo):
    """La misma estructura que el repositorio, con los programas en inglés, para que las herramientas la lean tal cual."""
    shutil.rmtree(GRABA, ignore_errors=True)
    for d in ("capitulos", "programas", "comprobaciones", "lab/avisos", "herramientas"):
        (GRABA / d).mkdir(parents=True)
    for g in GRABADO:
        (GRABA / "datos" / g).mkdir(parents=True)
    si = lambda n: not solo or n[:2] in solo  # noqa: E731
    for c in (EN / "chapters").glob("[0-9]*.md"):
        if si(c.name):
            shutil.copy(c, GRABA / "capitulos")
    for h, cambios in CAMBIOS.items():
        t = (RAIZ / "herramientas" / h).read_text(encoding="utf-8")
        for a, b in cambios:
            t = t.replace(a, b)
        (GRABA / "herramientas" / h).write_text(t, encoding="utf-8")
    (GRABA / "textos").symlink_to(RAIZ / "textos")
    for p in (RAIZ / "programas").iterdir():                   # lo que lee cada programa: su entrada, sus archivos y los que comparte
        if p.is_dir():
            (GRABA / "programas" / p.name).mkdir()
            for f in p.iterdir():
                q = GRABA / "programas" / p.name / archivo_en(f.name)
                q.write_text(codigo.traduce(f.read_text(encoding="utf-8"), p.name[:2]) if f.suffix == ".c" else f.read_text(encoding="utf-8"), encoding="utf-8")
        elif p.suffix in (".entrada", ".archivos"):
            shutil.copy(p, GRABA / "programas")
    for p in (RAIZ / "comprobaciones").iterdir():
        if not si(p.name) or p.suffix == ".txt":
            continue
        t, q = p.read_text(encoding="utf-8"), GRABA / "comprobaciones" / p.name
        q.write_text(codigo.traduce(t, codigo.ambito(p)) if p.suffix == ".c" else codigo.ordenes(t, codigo.ambito(p)) if p.suffix == ".ordenes" else t.replace("/palabras.c", "/words.c"), encoding="utf-8")
    if not solo:
        for p in (RAIZ / "lab" / "avisos").glob("*.c"):
            (GRABA / "lab" / "avisos" / p.name).write_text(codigo.traduce(p.read_text(encoding="utf-8"), codigo.ambito(p)), encoding="utf-8")


def graba(solo):
    monta_graba(solo)
    env = dict(os.environ)
    if rust := sorted(Path.home().glob(".rustup/toolchains/1.97.0-*/bin")):
        env["PATH"] = f"{rust[0]}:{env['PATH']}"
    corre(sys.executable, "herramientas/extraer.py", cwd=GRABA, env=env)
    for h in ("trazar", "ensamblar", "depurar", "vigilar", "probar", "medir", "comprobar") + (() if solo else ("avisos",)):
        r = subprocess.run([sys.executable, f"herramientas/{h}.py"], cwd=GRABA, env=env, capture_output=True, text=True)
        if r.returncode:
            raise SystemExit(f"{h}.py: {r.stdout[-1500:]}\n{r.stderr[-3000:]}")
        print(f"{h}: {len(r.stdout.splitlines())}", flush=True)
    del_original()


def grabado():
    """Dónde se guarda cada cosa que se acaba de grabar: {archivo de en/: archivo recién hecho}."""
    out = {EN / "datos" / g / p.name: p for g in GRABADO for p in sorted((GRABA / "datos" / g).glob("*.json"))}
    out |= {EN / "checks" / en_ingles(p.name): p for p in sorted((GRABA / "comprobaciones").iterdir())}
    return out | {EN / "lab" / "avisos" / p.name: p for p in sorted((GRABA / "lab" / "avisos").iterdir())}


def del_original():
    """Tres resultados que se toman de la grabación del libro en español, con los nombres traducidos. El contenedor donde se grabó la
    edición inglesa carga una biblioteca suya en todos los programas (/etc/ld.so.preload): con ella, ASan no se queja dentro de Valgrind
    (23-g), la suma sin valor inicial sale bien también con ASan (23-4), y en la pila quedan otros restos, que se ven en el array sin
    escribir de 26-palabras-2. En un Ubuntu corriente pasa lo del original."""
    lee = lambda p: json.loads(p.read_text(encoding="utf-8"))  # noqa: E731
    guarda = lambda p, x: p.write_text(json.dumps(x, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")  # noqa: E731
    d = GRABA / "datos" / "vigilancia" / "23-sanitizers-4.json"
    if d.exists():
        x, es = lee(d), lee(RAIZ / "datos" / "vigilancia" / d.name)
        x["ejecuciones"][1]["salida"] = json.loads(codigo.traduce(json.dumps(es["ejecuciones"][1]["salida"], ensure_ascii=False), "23-4"))
        guarda(d, x)
    c = GRABA / "comprobaciones" / "23-sanitizers-g.txt"
    if c.exists():
        ultima = (RAIZ / "comprobaciones" / c.name).read_text(encoding="utf-8").splitlines()[-1]
        if ultima not in c.read_text(encoding="utf-8").splitlines():
            c.write_text(c.read_text(encoding="utf-8").rstrip("\n") + f"\n{ultima}\n", encoding="utf-8")
    d = GRABA / "datos" / "trazas" / "26-palabras-2.json"
    if d.exists():                                                   # el mismo programa con el mismo texto: lo que cambia son los restos
        def restos(a, b):
            if isinstance(a, list) and isinstance(b, list) and len(a) == len(b):
                return [restos(x, y) for x, y in zip(a, b)]
            if isinstance(a, dict) and isinstance(b, dict):
                otras = {k: restos(v, b[k]) if k in b else v for k, v in a.items() if k not in RESTOS}
                return {k: b[k] if k in RESTOS else otras[k] for k in [*a, *[k for k in RESTOS if k not in a]] if k in otras or k in b}
            return a
        x, es = lee(d), lee(RAIZ / "datos" / "trazas" / d.name)
        x["pasos"] = [dict(p, pila=restos(p["pila"], q["pila"])) for p, q in zip(x["pasos"], es["pasos"], strict=True)]
        guarda(d, x)


def coinciden(viejo, nuevo):
    """¿Dicen lo mismo, con las tolerancias de herramientas/coincide.py (tiempos, procesos, restos de la pila)?"""
    sys.path.insert(0, str(RAIZ / "herramientas"))
    import coincide as c
    a, b = viejo.read_bytes(), nuevo.read_bytes()
    if a == b:
        return True
    if viejo.suffix != ".json":
        return c.textos(*(c.sin_procesos(c.sin_medidas(x.decode("utf-8"))) for x in (a, b)))
    x, y = (c.sin_medidas_json(c.sin_procesos(c.sin_temporales(json.loads(z)))) for z in (a, b))
    return c.valores(x, y) or viejo.parent.name == "trazas" and c.valores(c.sin_restos(x), c.sin_restos(y))


if __name__ == "__main__":
    shutil.rmtree(OBRA, ignore_errors=True)
    OBRA.mkdir()
    if "--graba" in sys.argv or "--comprobar" in sys.argv:
        solo = [a for a in sys.argv[1:] if a[0] != "-"]
        graba(solo)
        nuevos = grabado()
        cambian = [d for d, o in nuevos.items() if not d.exists() or not coinciden(d, o)]
        sobran = [] if solo else [p for d in ("datos", "checks", "lab/avisos") for p in (EN / d).rglob("*") if p.is_file() and p not in nuevos]
        if "--graba" in sys.argv:
            for d in cambian:                                       # lo que no ha cambiado no se toca
                d.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy(nuevos[d], d)
            for p in sobran:
                p.unlink()
            print(f"{len(nuevos)} archivos grabados, {len(cambian)} nuevos o cambiados, {len(sobran)} quitados")
        elif cambian or sobran:
            raise SystemExit("no coincide con lo guardado: " + ", ".join(p.relative_to(EN).as_posix() for p in cambian + sobran))
        else:
            print(f"{len(nuevos)} archivos, iguales que los guardados")
        if solo:
            raise SystemExit
    monta()
    if "--web" in sys.argv:
        web()
