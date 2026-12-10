#!/usr/bin/env python3
"""medir.py · cada programa del capítulo 25, medido de verdad y contado por Cachegrind.

Para cada programas/NOMBRE.c cuyo visualizador es el de rendimiento (programas/NOMBRE.opciones con
"medir": [{"nombre": …, "opciones": [...]}, …], que escribe extraer.py con config.ejecuciones):
  1. lo compila con las opciones de trazar.py y las de cada ejecución (por ejemplo -O2 o -DN=4096);
  2. lo ejecuta como vigilar.py (pseudoterminal, setarch -R, entorno vacío) y guarda lo que escribe. Las
     medidas de tiempo que escribe el propio programa van en líneas que empiezan por «~»: cambian en
     cada ejecución, y herramientas/coincide.py no las compara;
  3. lo ejecuta otra vez dentro de Cachegrind (valgrind --tool=cachegrind --cache-sim=yes), con una
     caché fija para que salga lo mismo en cualquier ordenador: L1 de instrucciones y de datos de 32 KiB,
     8 vías y líneas de 64 bytes, y una última de 8 MiB, 16 vías y líneas de 64 bytes. Cachegrind no
     mide: simula, y por eso sus cuentas son siempre las mismas. Exige que el programa escriba lo mismo
     (salvo las líneas «~»);
  4. de cachegrind.out.N se queda con las líneas de programa.c: instrucciones (Ir), lecturas y escrituras
     de datos (Dr, Dw), y fallos de la L1 de datos (D1mr, D1mw) y de la última (DLmr, DLmw); y del
     informe, las líneas del resumen;
  5. lo guarda todo en datos/rendimiento/NOMBRE.json.

Uso:  python3 herramientas/medir.py [programas/NOMBRE.c ...]
"""
import json
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from trazar import RAIZ, RUTA, ORDEN, compila, prepara   # noqa: E402
from vigilar import ejecuta   # noqa: E402

CACHE = ["--I1=32768,8,64", "--D1=32768,8,64", "--LL=8388608,16,64"]
CACHEGRIND = ["valgrind", "--tool=cachegrind", "--cache-sim=yes"] + CACHE + \
             ["--cachegrind-out-file=cachegrind.out", "--log-file=cachegrind.log"]
CAMPOS = ["Ir", "Dr", "Dw", "D1mr", "D1mw", "DLmr", "DLmw"]


def sin_medidas(t):
    return "".join(l for l in t.splitlines(keepends=True) if not l.startswith("~"))


def cuentas():
    """Las cuentas de Cachegrind de cada línea de programa.c, el total de esas líneas y su resumen."""
    eventos, archivo, lineas = None, None, {}
    for l in (RUTA / "cachegrind.out").read_text(encoding="utf-8").splitlines():
        if l.startswith("events:"):
            eventos = l.split()[1:]
        elif l.startswith("fl="):
            archivo = l[3:].strip()
        elif l[:1].isdigit() and archivo is not None and pathlib.PurePath(archivo).name == "programa.c":
            n, *v = map(int, l.split())
            d = dict(zip(eventos, v))
            fila = lineas.setdefault(str(n), [0] * len(CAMPOS))
            for i, c in enumerate(CAMPOS):
                fila[i] += d.get(c, 0)
    total = {c: sum(f[i] for f in lineas.values()) for i, c in enumerate(CAMPOS)}
    # el resumen de todo el programa (con la biblioteca de C), sin el número de proceso
    resumen = [re.sub(r"^==\d+== ?", "", l) for l in (RUTA / "cachegrind.log").read_text(encoding="utf-8").splitlines()
               if re.search(r"(I|D|LL|D1|LLd) +(refs|misses|miss rate)", l)]
    return {"campos": CAMPOS, "lineas": lineas, "total": total, "resumen": resumen}


def mide(ruta):
    ruta = pathlib.Path(ruta)
    ejecuciones = json.loads(ruta.with_suffix(".opciones").read_text(encoding="utf-8"))["medir"]
    t = {"codigo": ruta.read_text(encoding="utf-8"), "cache": CACHE, "ejecuciones": []}
    for ej in ejecuciones:
        # una -O sustituye a la -O0 de siempre; las demás opciones van delante
        opciones = ej.get("opciones", [])
        nivel = [o for o in opciones if re.fullmatch(r"-O[0-3sg]?", o)]
        resto = [o for o in opciones if o not in nivel and not o.endswith(".c")]
        otros = [o for o in opciones if o.endswith(".c")]   # otro .c que se compila junto al programa
        orden = ORDEN[:1] + resto + [nivel[-1] if nivel and o == "-O0" else o for o in ORDEN[1:]]
        orden = orden[:orden.index("programa.c") + 1] + otros + orden[orden.index("programa.c") + 1:]
        # los archivos de programas/NOMBRE/ (y los de .archivos) se copian antes de compilar: si la
        # ejecución compila otro .c junto al programa (capítulo 27), tiene que estar ya en la carpeta
        ok, mensajes = compila(ruta, orden, antes=lambda: prepara(ruta, limpia=False))
        if not ok:
            sys.exit(f"{ruta.name}: no compila ({ej['nombre']})\n{mensajes}")
        e = {"nombre": ej["nombre"], "compilacion": {"orden": "gcc " + " ".join(orden[1:]), "mensajes": mensajes}, "orden": "./programa"}
        prepara(ruta)
        e.update(ejecuta(["./programa"]))
        prepara(ruta)
        dentro = ejecuta(CACHEGRIND + ["./programa"])
        if sin_medidas(dentro["salida"]) != sin_medidas(e["salida"]):
            sys.exit(f"{ruta.name} ({ej['nombre']}): dentro de Cachegrind escribe otra cosa:\n{dentro['salida']}")
        e["cachegrind"] = dict(orden="valgrind --tool=cachegrind --cache-sim=yes ./programa", **cuentas())
        t["ejecuciones"].append(e)
    destino = RAIZ / "datos" / "rendimiento" / (ruta.stem + ".json")
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(json.dumps(t, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("Rendimiento:", ruta.stem, "(" + ", ".join(e["nombre"] for e in ejecuciones) + ")")


def es_de_rendimiento(ruta):
    o = pathlib.Path(ruta).with_suffix(".opciones")
    return o.exists() and bool(json.loads(o.read_text(encoding="utf-8")).get("medir"))


if __name__ == "__main__":
    for r in sys.argv[1:] or sorted(str(p) for p in (RAIZ / "programas").glob("*.c") if es_de_rendimiento(p)):
        mide(r)
