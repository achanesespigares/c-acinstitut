#!/usr/bin/env python3
"""ensamblar.py · el código máquina de cada programa, con -O0 y con -O2, línea a línea.

Para cada programas/NOMBRE.c cuyo visualizador es el de ensamblador (programas/NOMBRE.opciones con
"ensamblador": true, que escribe extraer.py):
  1. lo compila con GCC dos veces, con -O0 y con -O2 (las mismas opciones que trazar.py, salvo -O);
  2. desensambla cada ejecutable con objdump -d -l --inlines, y se queda con las funciones del programa
     (las que tienen alguna instrucción de programa.c): cada instrucción con su dirección, su texto,
     la línea de programa.c de la que sale y, si viene de una función copiada dentro de otra (inline),
     de qué función y en qué línea se copió;
  3. ejecuta las dos versiones, que tienen que escribir lo mismo;
  4. lo guarda todo en datos/ensamblador/NOMBRE.json.

Uso:  python3 herramientas/ensamblar.py [programas/NOMBRE.c ...]
"""
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from trazar import RAIZ, RUTA, GCC, ejecuta   # noqa: E402

NIVELES = ("O0", "O2")
FUNCION = re.compile(r"^[0-9a-f]+ <(\w+)>:$")
ORIGEN = re.compile(r"^(\w+)\(\):$")
LINEA = re.compile(r"^(/\S+):(\d+)(?: \(discriminator \d+\))?$")
INLINE = re.compile(r"^inlined by (/\S+):(\d+)")
INSTR = re.compile(r"^\s+([0-9a-f]+):\t(.*)$")


def orden(nivel):
    return [GCC, "-Wall", "-Wextra", "-g", "-" + nivel, "programa.c", "-o", "programa"]


def desensambla():
    """Las funciones del programa, en el orden en que están en el ejecutable."""
    texto = subprocess.run(["objdump", "-d", "-l", "--inlines", "--no-show-raw-insn", "programa"], cwd=RUTA,
                           capture_output=True, text=True, check=True, env={"PATH": os.environ["PATH"], "LC_ALL": "C"}).stdout
    fuente = str(RUTA / "programa.c")
    funciones, actual, origen, archivo, linea, en = [], None, None, None, None, []
    for l in texto.splitlines():
        if m := FUNCION.match(l):
            actual = {"nombre": m.group(1), "instrucciones": []}
            funciones.append(actual)
            origen, archivo, linea, en = m.group(1), None, None, []
        elif m := ORIGEN.match(l):
            origen = m.group(1)
        elif m := LINEA.match(l):
            archivo, linea, en = m.group(1), int(m.group(2)), []
        elif m := INLINE.match(l):
            if m.group(1) == fuente:
                en.append(int(m.group(2)))
        elif (m := INSTR.match(l)) and actual is not None:
            ins = {"dir": int(m.group(1), 16), "texto": re.sub(r"\s+", " ", m.group(2)).strip()}
            if archivo == fuente:
                ins["linea"] = linea
            if en:
                ins["en"] = en[0]               # la línea de programa.c donde se copió (la más interior)
            if origen and origen != actual["nombre"]:
                ins["de"] = origen              # la función copiada (inline)
            actual["instrucciones"].append(ins)
            en = []
    return [f for f in funciones if any("linea" in i or "en" in i for i in f["instrucciones"])]


def ensambla(ruta):
    ruta = pathlib.Path(ruta)
    t = {"codigo": ruta.read_text(encoding="utf-8")}
    salidas = {}
    for nivel in NIVELES:
        if RUTA.exists():
            shutil.rmtree(RUTA)
        RUTA.mkdir(parents=True)
        shutil.copy(ruta, RUTA / "programa.c")
        o = orden(nivel)
        r = subprocess.run(o, cwd=RUTA, capture_output=True, text=True, env={"PATH": os.environ["PATH"], "LC_ALL": "C"})
        if r.returncode != 0:
            sys.exit(f"{ruta.name}: no compila con -{nivel}\n{r.stderr}")
        t[nivel] = {"orden": "gcc " + " ".join(o[1:]), "mensajes": r.stderr, "funciones": desensambla()}
        salidas[nivel] = ejecuta(None)
    if salidas["O0"] != salidas["O2"]:
        sys.exit(f"{ruta.name}: con -O0 y con -O2 escribe otra cosa: {salidas}")
    t["ejecucion"] = salidas["O0"]
    destino = RAIZ / "datos" / "ensamblador" / (ruta.stem + ".json")
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(json.dumps(t, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("Ensamblador:", ruta.stem)


def es_de_ensamblador(ruta):
    o = pathlib.Path(ruta).with_suffix(".opciones")
    return o.exists() and json.loads(o.read_text(encoding="utf-8")).get("ensamblador")


if __name__ == "__main__":
    for r in sys.argv[1:] or sorted(str(p) for p in (RAIZ / "programas").glob("*.c") if es_de_ensamblador(p)):
        ensambla(r)
