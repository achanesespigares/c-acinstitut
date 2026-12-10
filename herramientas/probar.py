#!/usr/bin/env python3
"""probar.py · cada programa de pruebas del capítulo 24, con la cobertura de gcov.

Para cada programas/NOMBRE.c cuyo visualizador es el de pruebas (programas/NOMBRE.opciones con
"probar": [{"nombre": …, "opciones": [...]}, …], que escribe extraer.py con config.ejecuciones):
  1. lo compila con las opciones de trazar.py, más --coverage y las opciones de cada ejecución
     (por ejemplo -DNDEBUG o -fsanitize=address,undefined); con un sanitizer, sin --coverage: los
     contadores no servirían, y --coverage cambia el BuildId que ASan escribe en cada compilación;
  2. lo ejecuta como vigilar.py (en una pseudoterminal, con setarch -R y el entorno vacío) y guarda lo
     que escribe y cómo termina;
  3. si el programa ha terminado bien o mal, pero sin morir de una señal, el contador de cada línea lo
     da gcov (la de GCC 15, en formato JSON), y el resumen, gcov tal cual; si muere de una señal, no
     llega a guardar los contadores; con un sanitizer, tampoco se mide;
  4. lo guarda todo en datos/pruebas/NOMBRE.json.

Uso:  python3 herramientas/probar.py [programas/NOMBRE.c ...]
"""
import json
import os
import pathlib
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from trazar import RAIZ, RUTA, ORDEN, compila, prepara   # noqa: E402
from vigilar import ejecuta   # noqa: E402

GCOV = os.environ.get("GCOV", "gcov-15")


def cobertura():
    """Los contadores de cada línea de programa.c y el resumen de gcov (None si no hay datos)."""
    if not (RUTA / "programa.gcda").exists():
        return None
    env = {"PATH": os.environ["PATH"], "LC_ALL": "C"}
    j = subprocess.run([GCOV, "-j", "-t", "programa.c"], cwd=RUTA, capture_output=True, text=True, env=env, check=True)
    datos = json.loads(j.stdout)
    fichero = next(f for f in datos["files"] if f["file"] == "programa.c")
    lineas = {str(l["line_number"]): [l["count"], bool(l.get("unexecuted_block"))] for l in fichero["lines"]}
    r = subprocess.run([GCOV, "programa.c"], cwd=RUTA, capture_output=True, text=True, env=env, check=True)
    return {"lineas": lineas, "resumen": r.stdout}


def prueba(ruta):
    ruta = pathlib.Path(ruta)
    ejecuciones = json.loads(ruta.with_suffix(".opciones").read_text(encoding="utf-8"))["probar"]
    t = {"codigo": ruta.read_text(encoding="utf-8"), "ejecuciones": []}
    for ej in ejecuciones:
        vigilado = any(o.startswith("-fsanitize") for o in ej.get("opciones", []))
        orden = ORDEN[:1] + ([] if vigilado else ["--coverage"]) + ej.get("opciones", []) + ORDEN[1:]
        ok, mensajes = compila(ruta, orden)
        if not ok:
            sys.exit(f"{ruta.name}: no compila ({ej['nombre']})\n{mensajes}")
        e = {"nombre": ej["nombre"], "compilacion": {"orden": "gcc " + " ".join(orden[1:]), "mensajes": mensajes}, "orden": "./programa"}
        prepara(ruta, limpia=False)
        e.update(ejecuta(["./programa"]))
        # con un sanitizer, GCC añade a cada línea código que no se ejecuta (el que avisa de un error), y la
        # cobertura se llena de líneas a medias: solo se mide sin sanitizers
        e["cobertura"] = None if vigilado else cobertura()
        t["ejecuciones"].append(e)
    destino = RAIZ / "datos" / "pruebas" / (ruta.stem + ".json")
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(json.dumps(t, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("Pruebas:", ruta.stem, "(" + ", ".join(e["nombre"] for e in ejecuciones) + ")")


def es_de_pruebas(ruta):
    o = pathlib.Path(ruta).with_suffix(".opciones")
    return o.exists() and bool(json.loads(o.read_text(encoding="utf-8")).get("probar"))


if __name__ == "__main__":
    for r in sys.argv[1:] or sorted(str(p) for p in (RAIZ / "programas").glob("*.c") if es_de_pruebas(p)):
        prueba(r)
