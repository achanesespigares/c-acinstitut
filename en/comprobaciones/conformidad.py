"""conformidad.py · el intérprete del laboratorio en inglés, comparado con GCC 15 y gdb.

    python3 en/comprobaciones/conformidad.py            compara y se para si algo no coincide con en/lab/conformidad.json
    python3 en/comprobaciones/conformidad.py --guarda   compara y guarda el resultado en en/lab/conformidad.json

Es herramientas/conformidad.mjs tal cual, con los módulos traducidos, las trazas de en/datos, los programas de en/lab/avisos y las
comprobaciones de en/checks: las trazas tienen que ser iguales paso a paso, y los mensajes de GCC, letra a letra. Comprueba además que
cada mensaje tenga su explicación en inglés. El laboratorio lee en/lab/conformidad.json para decir cuántos programas coinciden.
"""
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

EN = Path(__file__).resolve().parent.parent
RAIZ = EN.parent
CAMBIOS = [("programa\\.c -o programa", "program\\.c -o program"), ("^\\(código", "^\\(exit code"), ("^\\(no compila", "^\\(does not compile")]

with tempfile.TemporaryDirectory() as d:
    d = Path(d)
    for a in ("lab/c", "herramientas", "datos"):
        (d / a).mkdir(parents=True)
    for m in sorted((RAIZ / "lab" / "c").glob("*.mjs")):
        t = EN / "textos" / f"{m.name}.txt"
        if t.exists():
            subprocess.run([sys.executable, EN / "traduce.py", m, t, d / "lab" / "c" / m.name], check=True, stdout=subprocess.DEVNULL)
        else:
            shutil.copy(m, d / "lab" / "c")
    for a, b in (("lab/vendor", RAIZ / "lab" / "vendor"), ("lab/avisos", EN / "lab" / "avisos"), ("datos/trazas", EN / "datos" / "trazas"),
                 ("comprobaciones", EN / "checks"), ("lab/diferencias-conocidas.json", RAIZ / "lab" / "diferencias-conocidas.json")):
        (d / a).symlink_to(b)
    s = (RAIZ / "herramientas" / "conformidad.mjs").read_text(encoding="utf-8")
    for a, b in CAMBIOS:
        if a not in s:
            raise SystemExit(f"herramientas/conformidad.mjs ha cambiado: ya no está «{a}»")
        s = s.replace(a, b)
    (d / "herramientas" / "conformidad.mjs").write_text(s, encoding="utf-8")
    r = subprocess.run(["node", "herramientas/conformidad.mjs"], cwd=d, capture_output=True, text=True)
    print(r.stdout + r.stderr)
    if r.returncode:
        raise SystemExit("el intérprete no coincide con GCC")
    nuevo, guardado = (d / "lab" / "conformidad.json").read_text(encoding="utf-8"), EN / "lab" / "conformidad.json"
if "--guarda" in sys.argv:
    guardado.write_text(nuevo, encoding="utf-8")
elif not guardado.exists() or json.loads(guardado.read_text(encoding="utf-8")) != json.loads(nuevo):
    raise SystemExit("en/lab/conformidad.json no está al día: pasa --guarda")
