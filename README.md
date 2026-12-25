# Mirar y ver · C · cómo piensa tu código

[![DOI](https://zenodo.org/badge/github/1490052269.svg)](https://doi.org/10.5281/zenodo.25641600)

Aprender C viendo cómo se ejecuta cada programa, línea a línea y con la memoria a la vista: la pila, el montón, las direcciones y los bytes. Es el octavo libro de la colección, después de los de Python, R, Julia, SageMath, Lean 4, MATLAB y SQL. Está hecho con Jupyter Book 2 (motor MyST) y se publica en GitHub Pages, en https://c.antonychanes.com.

## Las dos rutas

Cada capítulo tiene una **ruta base** (para el aula y el autoestudio) y apartados **A fondo** (qué hacen el compilador y el sistema por dentro, y cómo se trabaja como profesional), como los niveles SL y HL del IB. Un apartado «A fondo» se escribe así:

```markdown
:::{div}
:class: afondo
### 6 · Las cuatro etapas de GCC
…
:::
```

Si el apartado lleva dentro otra directiva (un bloque de código, un visualizador), se abre y se cierra con `::::{div}`. El interruptor `widgets/rutas.mjs`, al principio de cada capítulo, oculta o muestra esos bloques.

## Comprobado con GCC y gdb de verdad

Cada visualizador lleva justo encima su programa, en un bloque ```` ```c ````. En cada push, GitHub instala **GCC 15** y **gdb** (`.github/workflows/c.yml`):

1. `herramientas/extraer.py` saca los programas de los capítulos a `programas/`.
2. `herramientas/trazar.py` compila cada programa con `gcc -Wall -Wextra -g -O0` (C23, el estándar por defecto de GCC 15) y guarda lo que dice GCC. Si compila, lo ejecuta dos veces: solo, en una pseudoterminal, para guardar lo que escribe y cómo termina; y dentro de gdb con `herramientas/rastro_gdb.py`, que lo para después de cada línea y copia la pila (cada marco, con sus variables, sus direcciones y sus bytes), el montón (los bloques de `malloc`, `calloc` y `realloc`, y cuáles se han liberado) y lo que ha escrito. Las dos ejecuciones tienen que escribir lo mismo. Todo queda en `datos/trazas/`.
3. `herramientas/comprobar.py` compila y ejecuta las comprobaciones de cada capítulo (`comprobaciones/*.c`): cada dato que afirma el texto y no sale en un visualizador. Un `NN-x.ordenes` al lado añade órdenes de la terminal (`gcc -E`, `gcc -S`, `nm`…) cuya salida también se guarda.
4. `herramientas/coincide.py` falla si algo no coincide con lo guardado.

Para que las direcciones sean siempre las mismas, cada programa se compila y se ejecuta en la misma carpeta (`/tmp/mirar-y-ver-c`), con el entorno vacío y sin direcciones al azar (`disable-randomization` de gdb).

## El laboratorio

`capitulos/laboratorio.md` ejecuta C en el navegador con un intérprete propio, `lab/c/` (JavaScript, con tree-sitter para leer el C; ver `lab/vendor/LEEME.md`). Ejecuta el programa sobre una memoria de bytes con las direcciones del programa compilado con GCC 15 y la enseña con el mismo visualizador de los capítulos (`widgets/laboratorio.mjs` y `widgets/traza-c.mjs`). Lo que no sabe hacer lanza `NoSoportado`: el laboratorio se para y lo dice. Al compilar da los mismos errores y avisos que GCC 15 con `-Wall -Wextra`, letra a letra (`lab/c/avisos.mjs`, con los nombres de glibc en `lab/c/glibc.mjs`), y `lab/c/explica.mjs` explica cada uno en castellano.

`herramientas/conformidad.mjs` (`npm run conformidad`) ejecuta con el intérprete cada programa de `datos/trazas/` y compara su traza con la de GCC y gdb, paso a paso. Escribe el resumen en `lab/conformidad.json`, que da los ejemplos del laboratorio. `lab/diferencias-conocidas.json` lista las diferencias explicadas, de las que el laboratorio avisa. También compara los mensajes de compilación con los de GCC: los de los programas del libro, los de las comprobaciones y los de `lab/avisos/`, programas hechos para provocarlos (`herramientas/avisos.py` guarda lo que dice GCC de cada uno), y falla si alguno se queda sin explicar. En cada push lo comprueba `.github/workflows/conformidad.yml`.

## Trabajar con el libro

Requisitos: Node 18 o superior y, para las trazas, GCC 15, gdb y Python 3 (Linux x86-64; el libro se comprueba en Ubuntu 24.04).

```bash
npm ci                                 # instala MyST en la versión fijada
npx myst start                         # vista previa local
python3 herramientas/extraer.py        # programas de los capítulos
python3 herramientas/trazar.py         # trazas (GCC=gcc-15 por defecto)
python3 herramientas/comprobar.py      # comprobaciones
python3 herramientas/avisos.py         # lo que dice GCC de lab/avisos/
python3 herramientas/coincide.py       # ¿coincide con lo guardado?
npm run conformidad                    # ¿el intérprete del laboratorio da lo mismo que GCC?
```

## Cómo citarlo

Chanes Espigares, A. (2026). *Mirar y ver · C · cómo piensa tu código* (versión 0.1.0). AC Institut. <https://doi.org/10.5281/zenodo.25641602>

Ese DOI lleva siempre a la 0.1.0. Para recomendar el libro en general, usa <https://doi.org/10.5281/zenodo.25641600>, que lleva a la última versión.

## Licencia

Texto, diagramas y diseño: [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.es) © Antonio Chanes Espigares. Además, los programas de ejemplo del libro pueden copiarse, modificarse y compartirse libremente para aprender o enseñar.
