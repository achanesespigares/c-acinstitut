#!/usr/bin/env python3
"""vigilar.py · cada programa del capítulo 23, con y sin vigilantes de la memoria.

Para cada programas/NOMBRE.c cuyo visualizador es el de informes (programas/NOMBRE.opciones con
"vigilar": [...], que escribe extraer.py con las ejecuciones de config.ejecuciones):
  1. lo compila y lo ejecuta de cada una de estas maneras:
       sin       como siempre (las opciones de trazar.py);
       asan      con -fsanitize=address (AddressSanitizer, y con él LeakSanitizer);
       ubsan     con -fsanitize=undefined (UndefinedBehaviorSanitizer);
       valgrind  como siempre, pero ejecutado con valgrind --leak-check=full --track-origins=yes;
  2. guarda lo que escribe (el programa y la herramienta, por la misma pseudoterminal, como en una
     terminal) y cómo termina;
  3. lo guarda todo en datos/vigilancia/NOMBRE.json.

Para que las direcciones salgan iguales en cada ejecución, el programa se ejecuta con la
aleatorización de direcciones apagada (setarch -R), como hace gdb, y con el entorno vacío. Los
números de proceso (==1234==) cambian siempre: herramientas/coincide.py no los compara.

Uso:  python3 herramientas/vigilar.py [programas/NOMBRE.c ...]
"""
import json
import os
import pathlib
import pty
import shutil
import signal
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from trazar import RAIZ, RUTA, ORDEN, compila, prepara_carpeta   # noqa: E402

OPCIONES = {"sin": [], "asan": ["-fsanitize=address"], "ubsan": ["-fsanitize=undefined"], "valgrind": []}
DELANTE = {"valgrind": ["valgrind", "--leak-check=full", "--track-origins=yes"]}


def ejecuta(orden):
    maestro, esclavo = pty.openpty()
    # rutas completas y el entorno vacío de verdad: las variables de entorno van en la pila, y con otro PATH
    # (el del CI no es el de aquí) cambiarían las direcciones de la pila que citan ASan y Valgrind
    orden = [shutil.which(orden[0]) if not orden[0].startswith("./") else orden[0]] + orden[1:]
    p = subprocess.Popen([shutil.which("setarch"), "-R"] + orden, cwd=RUTA, stdin=subprocess.DEVNULL, stdout=esclavo, stderr=esclavo,
                         env={})
    os.close(esclavo)
    trozos = []
    while True:
        try:
            b = os.read(maestro, 65536)
        except OSError:
            break
        if not b:
            break
        trozos.append(b)
    os.close(maestro)
    rc = p.wait(timeout=120)
    out = {"salida": b"".join(trozos).decode("utf-8", "replace").replace("\r\n", "\n"), "codigo_salida": rc}
    if rc < 0:
        out["senal"] = signal.Signals(-rc).name
        out["codigo_salida"] = None
    return out


def vigila(ruta):
    ruta = pathlib.Path(ruta)
    cuales = json.loads(ruta.with_suffix(".opciones").read_text(encoding="utf-8"))["vigilar"]
    t = {"codigo": ruta.read_text(encoding="utf-8"), "ejecuciones": []}
    for h in cuales:
        orden = ORDEN[:1] + OPCIONES[h] + ORDEN[1:]
        ok, mensajes = compila(ruta, orden)
        if not ok:
            sys.exit(f"{ruta.name}: no compila con {h}\n{mensajes}")
        prepara_carpeta(None)
        ej = DELANTE.get(h, []) + ["./programa"]
        e = {"herramienta": h, "compilacion": {"orden": "gcc " + " ".join(orden[1:]), "mensajes": mensajes},
             "orden": " ".join(ej)}
        e.update(ejecuta(ej))
        t["ejecuciones"].append(e)
    destino = RAIZ / "datos" / "vigilancia" / (ruta.stem + ".json")
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(json.dumps(t, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("Vigilancia:", ruta.stem, "(" + ", ".join(cuales) + ")")


def es_de_vigilancia(ruta):
    o = pathlib.Path(ruta).with_suffix(".opciones")
    return o.exists() and bool(json.loads(o.read_text(encoding="utf-8")).get("vigilar"))


if __name__ == "__main__":
    for r in sys.argv[1:] or sorted(str(p) for p in (RAIZ / "programas").glob("*.c") if es_de_vigilancia(p)):
        vigila(r)
