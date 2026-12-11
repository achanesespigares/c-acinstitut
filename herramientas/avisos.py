#!/usr/bin/env python3
"""avisos.py · lo que dice GCC 15 de los programas de lab/avisos/.

Son programas hechos para provocar los avisos de GCC (-Wall -Wextra) que da el laboratorio: cada
uno se compila como los del libro (herramientas/trazar.py) y lo que escribe GCC se guarda, tal cual,
en lab/avisos/NOMBRE.txt. herramientas/conformidad.mjs comprueba que el intérprete del laboratorio
escribe exactamente lo mismo, y herramientas/coincide.py, que GCC sigue diciendo lo guardado.

Uso:  python3 herramientas/avisos.py [lab/avisos/*.c]
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from trazar import RAIZ, compila   # noqa: E402


def main():
    rutas = [pathlib.Path(a) for a in sys.argv[1:]] or sorted((RAIZ / "lab/avisos").glob("*.c"))
    for ruta in rutas:
        ok, mensajes = compila(ruta)
        ruta.with_suffix(".txt").write_text(mensajes)
        print(f"{ruta.name}: {'compila' if ok else 'no compila'}, {mensajes.count(': warning: ')} avisos, {mensajes.count(': error: ')} errores")


if __name__ == "__main__":
    main()
