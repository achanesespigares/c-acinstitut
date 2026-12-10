#!/usr/bin/env python3
"""comprobar.py · ejecuta las comprobaciones de cada capítulo.

Cada dato que afirma el texto y que no sale en un visualizador (las soluciones de los ejercicios,
lo que dice GCC en un apartado, la salida de un programa que solo se cita) tiene su programa en
comprobaciones/NN-nombre-x.c. Este script lo compila con las mismas opciones que trazar.py, lo
ejecuta en una pseudoterminal (como en una terminal de verdad) y escribe en NN-nombre-x.txt:

    $ gcc …            y lo que dice GCC
    $ ./programa       y lo que escribe el programa
    (código de salida, o la señal que lo para)

Si junto al programa hay un NN-nombre-x.entrada, va a su entrada estándar. Si hay un
NN-nombre-x.ordenes, cada línea es una orden de la terminal que se ejecuta en la carpeta del
programa después de compilarlo (por ejemplo «gcc -E programa.c | wc -l»), y su salida también se
guarda. «gcc» al principio de una orden es el mismo GCC que compila.
Después, herramientas/coincide.py compara los .txt con los guardados en el repositorio.

Uso:  python3 herramientas/comprobar.py [comprobaciones/*.c]
"""
import os
import pathlib
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from trazar import RAIZ, RUTA, GCC, ORDEN, compila, ejecuta, prepara   # noqa: E402


def comprueba(ruta):
    ruta = pathlib.Path(ruta)
    entrada = ruta.with_suffix(".entrada")
    ok, mensajes = compila(ruta)
    texto = "$ gcc " + " ".join(ORDEN[1:]) + "\n" + mensajes
    if ok:
        prepara(ruta)
        r = ejecuta(entrada if entrada.exists() else None)
        texto += "$ ./programa\n" + r["salida"]
        if not texto.endswith("\n"):
            texto += "⏎\n"   # el programa no termina su última línea
        texto += f"(señal {r['senal']})\n" if r.get("senal") else f"(código de salida {r['codigo_salida']})\n"
    else:
        texto += "(no compila)\n"
    ordenes = ruta.with_suffix(".ordenes")
    if ordenes.exists():
        for orden in filter(None, (l.strip() for l in ordenes.read_text(encoding="utf-8").splitlines())):
            real = GCC + orden[3:] if orden.startswith("gcc ") else orden
            r = subprocess.run(["sh", "-c", real], cwd=RUTA, capture_output=True, text=True,
                               env={"PATH": os.environ["PATH"], "LC_ALL": "C"})
            texto += "$ " + orden + "\n" + r.stdout + r.stderr
    ruta.with_suffix(".txt").write_text(texto, encoding="utf-8")
    print("Comprobación:", ruta.stem)


if __name__ == "__main__":
    archivos = sys.argv[1:] or sorted(str(p) for p in (RAIZ / "comprobaciones").glob("*.c"))
    for a in archivos:
        if not a.endswith(".c"):
            sys.exit(f"{a}: solo se comprueban programas .c")
        comprueba(a)
