---
title: Laboratorio
---

Aquí escribes tus propios programas y los ves pensar, con el mismo visualizador de los capítulos. Hay tres sitios donde ejecutarlos, de más cómodo a más completo. Empieza por el primero.

## 1 · En el navegador

Elige un ejemplo del libro o escribe el tuyo, y pulsa **Ejecutar**. No se instala nada: el programa se ejecuta en esta página.

```{anywidget} ../widgets/laboratorio.mjs
{"config":{"idea":""}}
```

En el navegador no hay GCC. Lo que ejecuta tu programa es un **intérprete** hecho para este libro: lee el C, lo ejecuta sobre una memoria de bytes con las mismas direcciones que el programa de verdad y lo enseña paso a paso, como gdb. Así ves la pila, las direcciones y los bytes igual que en los capítulos.

Un intérprete hecho a mano podría equivocarse sin que nadie lo notara. Por eso se compara con GCC. Cada programa del libro se compila con GCC 15 y se sigue con gdb. Después lo ejecuta el intérprete, y las dos trazas se comparan paso a paso: la línea, cada marco de la pila, cada variable con su dirección y sus bytes, lo que escribe el programa y cómo acaba. La comparación se repite cada vez que el libro cambia.

Ya ejecuta igual que GCC los 122 programas del libro. Sabe hacer variables, expresiones, decisiones, bucles, funciones, punteros, arrays y cadenas, con `printf`, `<string.h>` y `<ctype.h>`; `struct`, `union`, `enum` y `typedef`; y el montón: `malloc`, `calloc`, `realloc` y `free` dan las mismas direcciones que la biblioteca de C de Ubuntu (glibc 2.39), y los bloques liberados guardan los mismos bytes. Las variables globales y las `static` quedan en `.data`, `.bss` o `.rodata`, en las mismas direcciones que con GCC. Los punteros a función funcionan, y `qsort` y `bsearch` llaman a tu comparador en el mismo orden que la biblioteca de C. De ellos, lo único que no sabe es la dirección del código de cada función, porque no genera código máquina: un puntero a función sale como **¿?**, con el nombre de la función a la que apunta.

También lee y escribe archivos con `fopen`, `fprintf`, `fgets`, `fscanf`, `fread`, `fwrite`, `fseek` y `fclose`, con el búfer de cada `FILE` como el de glibc: ves qué espera en él y cuándo llega al disco. Cada ejemplo trae su carpeta, con los archivos que lee. Lo que teclearía quien usa el programa (lo que leen `scanf`, `getchar` o `fgets` de `stdin`) va en el cuadro **Entrada**.

Al compilar, dice lo mismo que GCC, letra a letra. Da sus errores: falta un `;`, una función sin su `#include`, un nombre mal escrito (con su «did you mean…?»), un `.` donde va `->`. Y da los avisos (`warning`) más frecuentes de `-Wall -Wextra`: una variable sin usar o leída sin valor, un `printf` o un `scanf` con un tipo que no toca, un `=` donde querías `==`, un número con signo comparado con otro sin signo, un `case` sin `break`, una función que puede acabar sin `return`, un puntero usado después de `free` o un `strcpy` que no cabe. Además, cada error y cada aviso sale explicado en castellano, con su línea: qué ha visto GCC, por qué importa y cómo se arregla. Se comprueba con los programas del libro y con otros hechos para provocarlos. Si GCC diera un aviso que el laboratorio todavía no conoce, aquí no saldría: Compiler Explorer los da todos.

Y para el programa como lo para el sistema: una división entre cero, un puntero nulo, una cadena de solo lectura, un array que se pasa y pisa el canario o un `free` dos veces del mismo bloque.

Cuando llega a algo que no sabe hacer, se para y te dice qué es. No se inventa lo que pasaría. Tampoco se inventa la memoria que el programa no ha escrito todavía, como una variable declarada sin valor. En el programa de verdad esa memoria tiene restos de antes, distintos en cada ejecución. El laboratorio la enseña como **¿?**.

## 2 · En la nube

Si el laboratorio se para, o quieres el compilador de verdad, usa [Compiler Explorer](https://godbolt.org). Ejecuta GCC en sus servidores, y desde el navegador ves el resultado y el código máquina que sale de tu programa.

El enlace que hay debajo del editor del laboratorio lo abre con tu programa, con GCC 15.2 y con las opciones del libro: `-Wall -Wextra -g -O0`. Lo compila, enseña el código máquina y lo ejecuta. Lo que no tiene es el visualizador.

## 3 · En tu ordenador

Para trabajar como en el libro, con gdb, Valgrind y los sanitizers, instala GCC 15 en tu ordenador.

- **Ubuntu 26.04**: `sudo apt install gcc-15 gdb valgrind`.
- **Ubuntu 24.04**: GCC 15 está en el PPA de las herramientas de Ubuntu, el mismo que usa la comprobación del libro. Escribe `sudo add-apt-repository ppa:ubuntu-toolchain-r/test`, luego `sudo apt update` y por último `sudo apt install gcc-15 gdb valgrind`.
- **macOS**: con [Homebrew](https://brew.sh), `brew install gcc@15`. La orden es `gcc-15`, porque `gcc` a secas, en un Mac, es otro compilador.
- **Windows**: instala WSL, Linux dentro de Windows. Escribe `wsl --install` en PowerShell, abierto como administrador, y luego sigue los pasos de Ubuntu dentro de WSL.

Después, compila y ejecuta como en los visualizadores:

```bash
gcc-15 -Wall -Wextra -g -O0 programa.c -o programa
./programa
```

GCC 15 usa C23 sin que se lo pidas.
