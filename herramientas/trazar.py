#!/usr/bin/env python3
"""trazar.py · compila cada programa del libro con GCC y lo traza con gdb, paso a paso.

Para cada programas/NN-nombre-k.c:
  1. lo copia a una carpeta fija (RUTA) y lo compila con GCC 15 (ORDEN). Lo que diga el compilador
     (avisos o errores) se guarda tal cual. Si no compila, la traza se queda ahí.
  2. lo ejecuta sin gdb, para guardar lo que escribe y cómo termina (el código de salida o la señal);
  3. lo ejecuta dentro de gdb con herramientas/rastro_gdb.py, que guarda, después de cada línea,
     la pila, el montón y lo que ha escrito el programa;
  4. comprueba que dentro y fuera de gdb escribe lo mismo, y guarda todo en datos/trazas/NOMBRE.json.

Las direcciones dependen de dónde está el programa y de su entorno: por eso se compila y se ejecuta
siempre en la misma carpeta, con el entorno vacío. Si un programa lee de la entrada, lo que lee va en
programas/NOMBRE.entrada. Si su visualizador lleva "dentro": true, extraer.py escribe
programas/NOMBRE.opciones y la traza enseña los marcos y el montón por dentro.

Uso:  python3 herramientas/trazar.py [programas/NOMBRE.c ...]
"""
import json
import os
import pathlib
import shutil
import subprocess
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
RUTA = pathlib.Path("/tmp/mirar-y-ver-c")
GCC = os.environ.get("GCC", "gcc-15")
ORDEN = [GCC, "-Wall", "-Wextra", "-g", "-O0", "programa.c", "-o", "programa"]


def compila(fuente, orden=ORDEN, antes=None):
    """antes, si se da, se llama con la carpeta ya creada y programa.c dentro, antes de compilar: medir.py
    lo usa para copiar los otros archivos que se compilan junto al programa (capítulo 27)."""
    if RUTA.exists():
        shutil.rmtree(RUTA)
    RUTA.mkdir(parents=True)
    shutil.copy(fuente, RUTA / "programa.c")
    if antes:
        antes()
    r = subprocess.run(orden, cwd=RUTA, capture_output=True, text=True, env={"PATH": os.environ["PATH"], "LC_ALL": "C"})
    return r.returncode == 0, r.stderr


def prepara_carpeta(datos):
    """Antes de cada ejecución: la carpeta solo con el programa, y con los archivos que lee si los hay
    (programas/NOMBRE/, guardados a mano en el repositorio). Así las dos ejecuciones empiezan igual."""
    for p in RUTA.iterdir():
        if p.name not in ("programa.c", "programa"):
            shutil.rmtree(p) if p.is_dir() else p.unlink()
    if datos:
        for p in sorted(datos.iterdir()):
            shutil.copy(p, RUTA / p.name)


def prepara(fuente, limpia=True):
    """prepara_carpeta con la carpeta del programa (programas/NOMBRE/) si la hay, y además los archivos
    que dice programas/NOMBRE.archivos: rutas desde la raíz del repositorio, una por línea
    (textos/quijote.txt), para no guardar dos veces un archivo grande. Lo usan las herramientas que no
    trazan (vigilar.py, probar.py, medir.py, comprobar.py): un libro entero no cabe en una traza.
    Con limpia=False no borra nada antes (probar.py necesita el programa.gcno que deja GCC)."""
    fuente = pathlib.Path(fuente)
    carpeta = fuente.with_suffix("")
    if limpia:
        prepara_carpeta(carpeta if carpeta.is_dir() else None)
    elif carpeta.is_dir():
        for p in sorted(carpeta.iterdir()):
            shutil.copy(p, RUTA / p.name)
    lista = fuente.with_suffix(".archivos")
    if lista.exists():
        for l in filter(None, (x.strip() for x in lista.read_text(encoding="utf-8").splitlines())):
            shutil.copy(RAIZ / l, RUTA / pathlib.Path(l).name)


def archivos_finales():
    """Lo que hay en la carpeta al acabar, aparte del programa: los archivos que ha escrito."""
    return {p.name: p.read_bytes().hex() for p in sorted(RUTA.iterdir())
            if p.is_file() and p.name not in ("programa.c", "programa", "salida.txt", "traza.json")}


def ejecuta(entrada):
    """El programa solo, como lo ejecutarías tú en una terminal: lo que escribe y cómo termina.
    La salida va a una pseudoterminal, no a una tubería: así stdout va por líneas, como en la
    terminal del lector, y lo que se escribe antes de que el programa se rompa no se pierde."""
    import pty, signal
    maestro, esclavo = pty.openpty()
    with open(entrada or os.devnull, "rb") as e:
        p = subprocess.Popen(["./programa"], cwd=RUTA, stdin=e, stdout=esclavo, stderr=esclavo, env={})
    os.close(esclavo)
    trozos = []
    while True:
        try:
            b = os.read(maestro, 4096)
        except OSError:
            break
        if not b:
            break
        trozos.append(b)
    os.close(maestro)
    rc = p.wait(timeout=20)
    salida = b"".join(trozos).decode("utf-8", "replace").replace("\r\n", "\n")
    out = {"salida": salida, "codigo_salida": rc}
    if rc < 0:   # terminado por una señal
        out["senal"] = signal.Signals(-rc).name
        out["codigo_salida"] = None
    return out


def traza(ruta):
    ruta = pathlib.Path(ruta)
    entrada = ruta.with_suffix(".entrada")
    entrada = entrada if entrada.exists() else None
    datos = ruta.with_suffix("")
    datos = datos if datos.is_dir() else None
    codigo = ruta.read_text(encoding="utf-8")
    ok, avisos = compila(ruta)
    t = {"codigo": codigo, "compilacion": {"orden": "gcc " + " ".join(ORDEN[1:]), "mensajes": avisos, "ok": ok}}
    if entrada:
        t["entrada"] = entrada.read_text(encoding="utf-8")   # lo que «escribe el usuario»: el visualizador lo enseña
    if ok:
        prepara_carpeta(datos)
        t["ejecucion"] = ejecuta(entrada)
        fuera = archivos_finales()
        prepara_carpeta(datos)
        env = {"PATH": os.environ["PATH"], "RASTRO_FUENTE": str(RUTA / "programa.c"),
               "RASTRO_SALIDA": str(RUTA / "salida.txt"), "RASTRO_JSON": str(RUTA / "traza.json")}
        if entrada:
            env["RASTRO_ENTRADA"] = str(entrada.resolve())
        opciones = ruta.with_suffix(".opciones")
        if opciones.exists() and json.loads(opciones.read_text(encoding="utf-8")).get("dentro"):
            env["RASTRO_POR_DENTRO"] = "1"     # los marcos palabra a palabra y las cabeceras del montón
        r = subprocess.run(["gdb", "-q", "-nx", "-batch", "-x", str(RAIZ / "herramientas" / "rastro_gdb.py"), "./programa"],
                           cwd=RUTA, capture_output=True, text=True, env=env, timeout=600)
        if not (RUTA / "traza.json").exists():
            sys.exit(f"{ruta.name}: gdb no ha escrito la traza\n{r.stdout[-2000:]}\n{r.stderr[-2000:]}")
        dentro = json.loads((RUTA / "traza.json").read_text(encoding="utf-8"))
        t.update({k: dentro[k] for k in ("pasos", "cortado")})
        # dentro de gdb tiene que hacer lo mismo que fuera
        if dentro["salida"] != t["ejecucion"]["salida"] and not dentro.get("senal"):
            sys.exit(f"{ruta.name}: dentro de gdb escribe otra cosa:\n{dentro['salida']!r}\n{t['ejecucion']['salida']!r}")
        if dentro.get("senal"):
            t["senal"] = dentro["senal"]
        if dentro.get("secciones"):
            t["secciones"] = dentro["secciones"]   # el mapa de la memoria: .text, .rodata, .data, .bss
        if dentro.get("archivos"):
            t["archivos_al_final"] = dentro["archivos"]   # el visualizador los enseña al terminar
        # y tiene que dejar los mismos archivos
        if {a["nombre"] for a in dentro.get("archivos", [])} != set(fuera):
            sys.exit(f"{ruta.name}: dentro de gdb deja otros archivos: {dentro.get('archivos')} {list(fuera)}")
    destino = RAIZ / "datos" / "trazas" / (ruta.stem + ".json")
    destino.write_text(json.dumps(t, ensure_ascii=False, indent=None, separators=(",", ":")) + "\n", encoding="utf-8")
    print("Traza:", ruta.stem, "" if ok else "(no compila)")


if __name__ == "__main__":
    def de_ensamblador(p):
        o = p.with_suffix(".opciones")
        d = json.loads(o.read_text(encoding="utf-8")) if o.exists() else {}
        return d.get("ensamblador") or d.get("gdb") or d.get("vigilar") or d.get("probar") or d.get("medir")
    # los programas de los visualizadores de ensamblador, de gdb y de informes no se trazan: los usan
    # herramientas/ensamblar.py, herramientas/depurar.py y herramientas/vigilar.py
    for r in sys.argv[1:] or sorted(str(p) for p in (RAIZ / "programas").glob("*.c") if not de_ensamblador(p)):
        traza(r)
