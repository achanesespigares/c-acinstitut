#!/usr/bin/env python3
"""depurar.py · graba una sesión de gdb con cada programa del capítulo 22.

Para cada programas/NOMBRE.c cuyo visualizador es el de gdb (programas/NOMBRE.opciones con
"gdb": true, y las órdenes en programas/NOMBRE.gdb, una por línea, que escribe extraer.py):
  1. lo compila con GCC como trazar.py (-g -O0) y lo ejecuta solo, para guardar lo que escribe;
  2. lo abre con gdb y le da las órdenes una a una (herramientas/sesion_gdb.py). Guarda lo que
     escribe gdb con cada orden, lo que escribe el programa, dónde se ha parado y qué paradas hay;
  3. lo guarda todo en datos/gdb/NOMBRE.json.

gdb escribe dos líneas sobre hilos cada vez que arranca el programa («[Thread debugging using
libthread_db enabled]» y «Using host libthread_db library …»): no dicen nada del programa y se quitan.

Uso:  python3 herramientas/depurar.py [programas/NOMBRE.c ...]
"""
import json
import os
import pathlib
import re
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from trazar import RAIZ, RUTA, ORDEN, compila, ejecuta, prepara_carpeta   # noqa: E402

MARCA = re.compile(r"^@@ORDEN (\d+)@@$")
HILOS = re.compile(r"^(\[Thread debugging using libthread_db enabled\]|Using host libthread_db library .*)$")


def depura(ruta):
    ruta = pathlib.Path(ruta)
    ordenes = ruta.with_suffix(".gdb")
    if not ordenes.exists():
        sys.exit(f"{ruta.name}: faltan las órdenes de gdb ({ordenes.name})")
    ok, avisos = compila(ruta)
    if not ok:
        sys.exit(f"{ruta.name}: no compila\n{avisos}")
    t = {"codigo": ruta.read_text(encoding="utf-8"),
         "compilacion": {"orden": "gcc " + " ".join(ORDEN[1:]), "mensajes": avisos}}
    prepara_carpeta(None)
    t["ejecucion"] = ejecuta(None)
    prepara_carpeta(None)
    env = {"PATH": os.environ["PATH"], "LC_ALL": "C", "HOME": str(RUTA), "SESION_ORDENES": str(ordenes.resolve()),
           "SESION_JSON": str(RUTA / "sesion.json")}
    r = subprocess.run(["gdb", "-q", "-nx", "-batch", "-x", str(RAIZ / "herramientas" / "sesion_gdb.py"), "./programa"],
                       cwd=RUTA, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, env=env, timeout=120)
    if not (RUTA / "sesion.json").exists() or "@@FIN@@" not in r.stdout:
        sys.exit(f"{ruta.name}: la sesión de gdb no ha terminado\n{r.stdout[-3000:]}")
    pasos = json.loads((RUTA / "sesion.json").read_text(encoding="utf-8"))
    # lo que escribe gdb, repartido entre las órdenes
    trozos, actual, inicio = {}, None, []
    for l in r.stdout.split("@@FIN@@")[0].split("\n"):
        if m := MARCA.match(l):
            actual = int(m.group(1))
            trozos[actual] = []
        elif HILOS.match(l):
            continue
        elif actual is None:
            inicio.append(l)
        else:
            trozos[actual].append(l)
    t["inicio"] = "\n".join(inicio).strip("\n")
    for k, p in enumerate(pasos):
        p["gdb"] = "\n".join(trozos.get(k, [])).strip("\n")
    t["pasos"] = pasos
    destino = RAIZ / "datos" / "gdb" / (ruta.stem + ".json")
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(json.dumps(t, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("Sesión de gdb:", ruta.stem, f"({len(pasos)} órdenes)")


def es_de_gdb(ruta):
    o = pathlib.Path(ruta).with_suffix(".opciones")
    return o.exists() and json.loads(o.read_text(encoding="utf-8")).get("gdb")


if __name__ == "__main__":
    for r in sys.argv[1:] or sorted(str(p) for p in (RAIZ / "programas").glob("*.c") if es_de_gdb(p)):
        depura(r)
