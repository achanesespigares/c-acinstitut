"""sesion_gdb.py · una sesión de gdb grabada orden a orden (se ejecuta dentro de gdb).

Lo lanza herramientas/depurar.py:

    gdb -q -nx -batch -x herramientas/sesion_gdb.py ./programa

con SESION_ORDENES (un archivo con las órdenes, una por línea) y SESION_JSON (dónde guardar lo que
pasa) en el entorno. Antes de cada orden escribe en la salida de gdb una marca, @@ORDEN k@@, para que
depurar.py sepa qué ha escrito gdb con cada una (también lo que escribe al pararse, que no se puede
capturar con gdb.execute(..., to_string=True)). El programa no escribe en la salida de gdb: escribe en
una pseudoterminal propia (la orden tty de gdb), que se lee después de cada orden.

Después de cada orden guarda dónde está parado el programa (función y línea), qué paradas hay y si el
programa sigue vivo.
"""
import json
import os
import pty

import gdb

FUENTE = "programa.c"


def lee(maestro):
    trozos = []
    while True:
        try:
            b = os.read(maestro, 65536)
        except (BlockingIOError, OSError):
            break
        if not b:
            break
        trozos.append(b)
    return b"".join(trozos).decode("utf-8", "replace").replace("\r\n", "\n")


def donde():
    """La función y la línea de programa.c donde está parado el programa, si está vivo."""
    if gdb.selected_inferior().pid <= 0:
        return None
    try:
        f = gdb.selected_frame()
    except gdb.error:
        return None
    sal = f.find_sal()
    out = {"funcion": f.name()}
    if sal.symtab is not None and os.path.basename(sal.symtab.filename) == FUENTE:
        out["linea"] = sal.line
    return out


def paradas():
    out = []
    for b in gdb.breakpoints():
        if not b.visible:
            continue
        p = {"numero": b.number}
        if b.type == gdb.BP_BREAKPOINT:
            p["tipo"] = "break"
            lineas = sorted({l.source[1] for l in b.locations if l.source and os.path.basename(l.source[0]) == FUENTE})
            if lineas:
                p["linea"] = lineas[0]
            if b.condition:
                p["condicion"] = b.condition
        else:
            p["tipo"] = "watch"
            p["expresion"] = b.expression
        p["activa"] = b.enabled
        out.append(p)
    return out


def main():
    ordenes = [l for l in open(os.environ["SESION_ORDENES"], encoding="utf-8").read().split("\n") if l.strip()]
    for c in ("set confirm off", "set pagination off", "set width 0", "set height 0", "set style enabled off",
              "set debuginfod enabled off", "set debug-file-directory /nonexistent/mirar-y-ver-c",
              "unset environment"):
        gdb.execute(c, to_string=True)
    maestro, esclavo = pty.openpty()
    os.set_blocking(maestro, False)
    gdb.execute("tty " + os.ttyname(esclavo), to_string=True)
    pasos = []
    for k, orden in enumerate(ordenes):
        gdb.write(f"@@ORDEN {k}@@\n")
        gdb.flush()
        error = None
        try:
            gdb.execute(orden, from_tty=True)
        except gdb.error as e:
            error = str(e)
            gdb.write(error + "\n")
        gdb.flush()
        pasos.append({"orden": orden, "programa": lee(maestro), "donde": donde(), "paradas": paradas(),
                      **({"error": True} if error else {})})
    gdb.write("@@FIN@@\n")
    gdb.flush()
    with open(os.environ["SESION_JSON"], "w", encoding="utf-8") as f:
        json.dump(pasos, f, ensure_ascii=False)
    if gdb.selected_inferior().pid > 0:
        gdb.execute("kill", to_string=True)


main()
