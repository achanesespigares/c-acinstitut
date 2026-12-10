#!/usr/bin/env python3
"""extraer.py · saca de los capítulos los programas que llevan visualizador.

Cada visualizador del libro es un bloque

    ```{anywidget} ../widgets/traza-c.mjs
    {"archivo":"datos/trazas/01-compilar-1.json", ...}
    ```

y su programa es el bloque de código C que tiene justo encima. Lo mismo con el visualizador de
ensamblador (widgets/ensamblador.mjs, datos/ensamblador/NOMBRE.json), que hace herramientas/ensamblar.py, y
con el de gdb (widgets/gdb.mjs, datos/gdb/NOMBRE.json), que hace herramientas/depurar.py con las órdenes de
config.ordenes (las escribe en programas/NOMBRE.gdb), y con el de informes (widgets/vigilancia.mjs,
datos/vigilancia/NOMBRE.json), que hace herramientas/vigilar.py con las ejecuciones de config.ejecuciones, y con
el de pruebas (widgets/pruebas.mjs, datos/pruebas/NOMBRE.json), que hace herramientas/probar.py, y con el de
rendimiento (widgets/rendimiento.mjs, datos/rendimiento/NOMBRE.json), que hace herramientas/medir.py. Este script escribe ese programa en
programas/01-compilar-1.c, con el mismo nombre que la traza. Después, herramientas/trazar.py lo
compila con GCC, lo traza con gdb y escribe la traza.

Uso:  python3 herramientas/extraer.py [capitulos/*.md]
"""
import json
import pathlib
import re
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
BLOQUE = re.compile(r"^(`{3,})\s*(c|\{anywidget\}\s*\S*(?:traza-c|ensamblador|gdb|vigilancia|pruebas|rendimiento)\.mjs)\s*$")
EXTENSION = {"c": ".c"}


def bloques(texto):
    """Los bloques de código del capítulo, en orden: (clase, contenido)."""
    lineas, i, out = texto.split("\n"), 0, []
    while i < len(lineas):
        m = BLOQUE.match(lineas[i].strip())
        if not m:
            i += 1
            continue
        valla, clase, j = m.group(1), m.group(2), i + 1
        while j < len(lineas) and lineas[j].strip() != valla:
            j += 1
        tipo = ("ensamblador" if "ensamblador" in clase else "gdb" if "gdb.mjs" in clase else "vigilancia" if "vigilancia" in clase else "pruebas" if "pruebas.mjs" in clase else "rendimiento" if "rendimiento.mjs" in clase else "widget") if "anywidget" in clase else clase
        out.append((tipo, "\n".join(lineas[i + 1:j])))
        i = j + 1
    return out


def main(archivos):
    destino = RAIZ / "programas"
    destino.mkdir(exist_ok=True)
    escritos = []
    for ruta in archivos:
        previo = None
        for clase, contenido in bloques(pathlib.Path(ruta).read_text(encoding="utf-8")):
            if clase not in ("widget", "ensamblador", "gdb", "vigilancia", "pruebas", "rendimiento"):
                previo, lengua = contenido, clase
                continue
            datos = json.loads(contenido or "{}")
            if "archivo" not in datos:
                continue                      # el laboratorio no tiene programa
            if previo is None:
                sys.exit(f"{ruta}: el visualizador {datos['archivo']} no tiene un programa encima")
            nombre = pathlib.Path(datos["archivo"]).stem
            (destino / f"{nombre}{EXTENSION[lengua]}").write_text(previo.rstrip("\n") + "\n", encoding="utf-8")
            # opciones para el trazador: "dentro" enseña los marcos palabra a palabra y las cabeceras del montón
            opciones = {k: True for k in ("dentro",) if datos.get("config", {}).get(k)}
            if clase == "ensamblador":
                opciones["ensamblador"] = True    # lo compila y lo desensambla ensamblar.py, no trazar.py
            if clase == "gdb":
                opciones["gdb"] = True            # lo abre con gdb depurar.py, con las órdenes de config.ordenes
                (destino / f"{nombre}.gdb").write_text("\n".join(datos["config"]["ordenes"]) + "\n", encoding="utf-8")
            if clase == "vigilancia":
                opciones["vigilar"] = datos["config"]["ejecuciones"]   # las ejecuciones de vigilar.py: sin, asan, ubsan, valgrind
            if clase == "pruebas":
                opciones["probar"] = datos["config"]["ejecuciones"]    # las de probar.py: [{nombre, opciones}]
            if clase == "rendimiento":
                opciones["medir"] = datos["config"]["ejecuciones"]     # las de medir.py: [{nombre, opciones}]
            if opciones:
                (destino / f"{nombre}.opciones").write_text(json.dumps(opciones) + "\n", encoding="utf-8")
            escritos.append(nombre)
            previo = None
    print("Programas:", ", ".join(escritos) if escritos else "ninguno")


if __name__ == "__main__":
    main(sys.argv[1:] or sorted(str(p) for p in (RAIZ / "capitulos").glob("*.md")))
