---
title: Archivos
subtitle: Lo que queda cuando el programa termina
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

Todo lo que hace un programa vive en su memoria: la pila, el montón. Cuando termina, el sistema se la queda entera, y las palabras contadas o las notas calculadas desaparecen con ella.

Para que algo dure hay que escribirlo fuera, en un **archivo**: una fila de bytes con nombre que el sistema guarda en el disco y que otro programa, o el mismo mañana, puede volver a leer.

## La pregunta

Hasta ahora, los datos de cada programa venían escritos en su código, y lo que calculaba salía por la terminal y se perdía. ¿Cómo escribe un programa de C en un archivo, cómo lo lee después, y qué pasa por el camino?

## La idea

En C, un archivo se usa a través de un **`FILE *`**. `fopen` abre el archivo y devuelve la dirección de un `FILE`: una ficha que guarda la biblioteca de C con todo lo que necesita para usarlo, entre otras cosas por dónde va en el archivo. Las funciones de siempre tienen su versión para archivos, con el `FILE *` como primer argumento: `fprintf` y `fscanf` son `printf` y `scanf` para un archivo, y `fgets` lee una línea. Al terminar, `fclose` lo cierra.

Por el camino hay un **búfer**: un trozo de memoria donde la biblioteca junta lo que escribes antes de mandarlo al disco, o donde guarda lo que ha leído de él antes de entregártelo. Ir al disco cuesta mucho más que copiar unos bytes en la memoria, así que se va pocas veces y con mucho de golpe. Un archivo recién abierto tiene un búfer completo, salvo si está conectado a una terminal, que lo tiene línea a línea.

La terminal también son archivos: `stdin`, `stdout` y `stderr` son tres `FILE *` que ya están abiertos cuando empieza el programa. `printf(…)` es `fprintf(stdout, …)`.

## Construcción

En todos los programas del capítulo, el visualizador enseña, debajo de la terminal, los archivos que hay en la carpeta del programa: lo que de verdad hay en el disco en cada paso. Y en la memoria, cada `FILE *` dice a qué archivo va, por dónde va y qué espera en su búfer.

### 1 · Escribir un archivo

:::{tip} Predice
Después de la línea 10, ¿qué hay en el disco dentro de `notas.txt`?
:::

```c
#include <stdio.h>

int main(void) {
    FILE *f = fopen("notas.txt", "w");
    if (f == NULL) {
        perror("notas.txt");
        return 1;
    }
    fprintf(f, "Ana %.1f\n", 8.5);
    fprintf(f, "Biel %d\n", 7);
    fclose(f);
    printf("Guardado\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/16-archivos-1.json","config":{"etiqueta":"fprintf","idea":"fprintf no escribe en el disco: deja el texto en el búfer del FILE. fclose lo vacía en el archivo y lo cierra.","titulo":"Dos líneas que esperan"}}
```

El modo `"w"` de la línea 4 abre el archivo para escribir: como `notas.txt` no existía, lo crea, y en el panel de archivos aparece vacío. Si hubiera existido, lo habría dejado vacío igualmente: `"w"` empieza siempre de cero.

Las líneas 9 y 10 escriben las dos notas, pero en el disco `notas.txt` sigue vacío. El texto está en el búfer de `f`: `"Ana 8.5↵Biel 7↵"`, 15 bytes esperando. Es en la línea 11, con `fclose`, cuando la biblioteca los manda al disco de una vez y cierra el archivo. Después, `f` apunta a un `FILE` que ya no existe, y no se puede usar.

Si `fopen` no puede abrir el archivo, devuelve `NULL`: por eso la línea 5 lo comprueba. `perror` escribe en `stderr` el nombre que le das y el motivo del error.

### 2 · Leer línea a línea

Este programa encuentra `notas.txt` ya escrito, con tres líneas, y lo lee con `fgets`, que lee una línea cada vez.

:::{tip} Predice
¿Cuántos bytes lee del disco el primer `fgets`? ¿Y el segundo?
:::

```c
#include <stdio.h>

int main(void) {
    FILE *f = fopen("notas.txt", "r");
    if (f == NULL) {
        perror("notas.txt");
        return 1;
    }
    char linea[32];
    int n = 0;
    while (fgets(linea, sizeof linea, f) != NULL) {
        n++;
        printf("%d: %s", n, linea);
    }
    fclose(f);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/16-archivos-2.json","config":{"etiqueta":"fgets","idea":"El primer fgets lee del disco todo lo que cabe en el búfer; los siguientes solo copian del búfer la línea siguiente.","titulo":"Una lectura del disco, tres líneas"}}
```

Escribe `1: Ana 8.5`, `2: Biel 7` y `3: Carla 9.25`. Pero mira la posición de `f` en el disco: después del primer `fgets` ya está en el byte 26, el final. La biblioteca ha leído el archivo entero de golpe, porque cabe en su búfer, y `fgets` le ha entregado solo la primera línea. Los otros dos `fgets` no tocan el disco: copian del búfer.

`fgets` lee hasta el salto de línea, que se queda en `linea`, o hasta llenar el array menos uno, para el cero del final. Cuando no queda nada, devuelve `NULL`, y `f` dice que ha llegado al final: el bucle de la línea 11 termina.

### 3 · Leer con formato

`fscanf` es `scanf` para un archivo: lee los datos según un formato y devuelve cuántos ha conseguido guardar.

:::{tip} Predice
¿Qué devuelve `fscanf` en cada vuelta? ¿Y cuando ya no queda nada?
:::

```c
#include <stdio.h>

int main(void) {
    FILE *f = fopen("notas.txt", "r");
    if (f == NULL) {
        perror("notas.txt");
        return 1;
    }
    char nombre[16];
    double nota, suma = 0;
    int n = 0;
    while (fscanf(f, "%15s %lf", nombre, &nota) == 2) {
        suma += nota;
        n++;
    }
    fclose(f);
    printf("%d notas, media %.2f\n", n, suma / n);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/16-archivos-3.json","config":{"etiqueta":"fscanf","idea":"fscanf devuelve cuántos datos ha leído. El bucle sigue mientras lea los dos que espera cada línea.","titulo":"Tres notas y su media"}}
```

Escribe `3 notas, media 8.25`. Cada vuelta, `%15s` lee una palabra, el nombre, y `%lf` un `double`, la nota: `fscanf` devuelve 2, y el bucle sigue. Los espacios y los saltos de línea los salta solo. En la cuarta vuelta ya no queda nada, y devuelve `EOF`, que vale −1: no es 2, y el bucle se acaba.

El `15` de `%15s` es el tamaño de `nombre` menos uno: sin él, un nombre de 20 letras se saldría del array, como el `strcpy` del capítulo 8. Y comparar con `== 2`, y no con `!= EOF`, también protege de una línea mal escrita: si una nota no fuera un número, `fscanf` devolvería 1, y el bucle pararía en lugar de dar vueltas con datos viejos.

### 4 · Leer sin mirar

:::{tip} Predice
Este programa busca `notas.txt` en una carpeta donde no está. ¿Qué pasa en la línea 6?
:::

```c
#include <stdio.h>

int main(void) {
    FILE *f = fopen("notas.txt", "r");
    char linea[32];
    fgets(linea, sizeof linea, f);
    printf("%s", linea);
    fclose(f);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/16-archivos-4.json","config":{"etiqueta":"sin comprobar NULL","idea":"Si fopen no puede abrir el archivo, devuelve NULL. Usar ese NULL como si fuera un FILE rompe el programa.","titulo":"Un archivo que no está"}}
```

`fopen` no encuentra el archivo: devuelve `NULL`, y `f` lo guarda. La línea 6 le pasa ese `NULL` a `fgets`, que intenta leer del `FILE` que hay en la dirección 0. `SIGSEGV`, dentro de la biblioteca de C: no llega a escribir nada.

Un archivo que no se puede abrir no es raro: no existe, tiene otro nombre, no hay permiso para leerlo. Por eso, después de cada `fopen` va la comprobación de los programas anteriores, y `perror` explica qué ha pasado: aquí habría escrito `notas.txt: No such file or directory`.

### 5 · Lo que se queda en el búfer

:::{tip} Predice
El programa escribe `paso 1`, lo manda al disco con `fflush`, escribe `paso 2` y se rompe en la línea 11. ¿Qué queda en `diario.txt`?
:::

```c
#include <stdio.h>

int main(void) {
    FILE *f = fopen("diario.txt", "w");
    if (f == NULL)
        return 1;
    fprintf(f, "paso 1\n");
    fflush(f);
    fprintf(f, "paso 2\n");
    int *p = NULL;
    *p = 3;
    fclose(f);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/16-archivos-5.json","config":{"etiqueta":"fflush","idea":"Lo que está en el búfer cuando el programa se rompe no llega nunca al disco. fflush lo manda antes, sin cerrar el archivo.","titulo":"Un paso que no se guarda"}}
```

`fflush`, en la línea 8, vacía el búfer en el disco sin cerrar el archivo: en el panel, `diario.txt` pasa a tener `paso 1`. La línea 9 deja `paso 2` en el búfer, y la 11 escribe en la dirección 0: `SIGSEGV`. El programa muere sin llegar al `fclose`, y en el disco queda solo `paso 1`. `paso 2` se ha perdido con la memoria del programa.

Si un programa termina bien, volviendo de `main` o con `exit`, la biblioteca vacía y cierra todos los archivos que siguen abiertos. Si muere por una señal, no. Por eso un programa que escribe un registro de lo que hace, para saber dónde se rompe, llama a `fflush` después de cada línea importante, o escribe en `stderr`, que no espera.

::::{div}
:class: afondo
### 6 · Bytes en lugar de texto

`fprintf` escribe los números como texto: `8.5` son tres caracteres. `fwrite` escribe los bytes de la memoria tal cual, sin convertir nada, y `fread` los lee igual. Un archivo así es **binario**: no se puede leer con un editor, pero se escribe y se lee sin conversiones, y cada registro mide lo mismo, así que se puede saltar directamente al que quieras con `fseek`.

:::{tip} Predice
El archivo guarda dos `struct nota` de 16 bytes. ¿Cuánto mide? ¿Qué lee el `fread` de la línea 20?
:::

```c
#include <stdio.h>

struct nota {
    char nombre[8];
    double valor;
};

int main(void) {
    struct nota notas[2] = {{"Ana", 8.5}, {"Biel", 7}};
    FILE *f = fopen("notas.bin", "wb");
    if (f == NULL)
        return 1;
    fwrite(notas, sizeof(struct nota), 2, f);
    fclose(f);
    struct nota leida;
    f = fopen("notas.bin", "rb");
    if (f == NULL)
        return 1;
    fseek(f, sizeof(struct nota), SEEK_SET);
    fread(&leida, sizeof(struct nota), 1, f);
    fclose(f);
    printf("%s %.1f\n", leida.nombre, leida.valor);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/16-archivos-6.json","config":{"etiqueta":"binario","idea":"fwrite copia al archivo los bytes de la memoria tal cual. Como cada registro mide lo mismo, fseek salta directamente al que quieras.","titulo":"Dos registros de 16 bytes"}}
```

`notas.bin` mide 32 bytes: los dos `struct`, byte a byte, como estaban en la memoria. En el panel se ven: `41 6e 61 00`, que es «Ana» y su cero, los ceros que faltan hasta 8, y después `00 00 00 00 00 00 21 40`, que son los 8 bytes del `double` 8.5, con el byte de menos peso primero. El número no está escrito como texto en ninguna parte.

`fseek(f, sizeof(struct nota), SEEK_SET)` coloca la posición en el byte 16, sin leer nada de lo que hay antes, y `fread` lee los 16 bytes del segundo registro en `leida`: escribe `Biel 7.0`. Con un archivo de texto, para llegar a la segunda línea habría que leer la primera, porque cada línea mide lo que mide.

El precio es que el archivo depende de la máquina: el tamaño de cada tipo, el orden de los bytes, el relleno del `struct` (capítulo 9). Otro ordenador, u otro compilador, podría leer otra cosa. La `b` de `"wb"` y `"rb"` no cambia nada en Linux; en Windows evita que se toquen los bytes de salto de línea.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Abrir | `fopen`, que devuelve un `FILE *` o `NULL` | `open()`, que lanza `FileNotFoundError` si no existe | `File::open()`, que devuelve un `Result`: `Err` si no existe |
| Leer línea a línea | `fgets` en un array | `for linea in f:` | `BufReader::new(f).lines()` |
| Cerrar | `fclose`, a mano | Al salir del bloque `with` | Al dejar de existir la variable |
| El búfer | Siempre; `fflush` lo vacía | Siempre; `f.flush()` | `File` no tiene; `BufWriter` sí, y se vacía al dejar de existir |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. Abrir un archivo que no existe da en Python `FileNotFoundError: [Errno 2] No such file or directory: 'notas.txt'`, y en Rust, un `Err` que dice `No such file or directory (os error 2)`: el mismo error 2 del sistema que en C, `ENOENT`, con tres formas de avisar. Ninguno de los dos deja usar el archivo sin mirar antes si se ha abierto.
:::

## Conexiones

- El proyecto del capítulo 26 lee un libro entero de un archivo de texto, palabra a palabra, para contarlas con la tabla hash del capítulo 14.
- Los `ctid` del [capítulo 18 del libro de SQL](https://sql.antonychanes.com/capitulos/indices), como `(90,96)`, son la página 90 del archivo de la tabla y la fila 96 dentro de ella: PostgreSQL guarda cada tabla en un archivo binario de páginas del mismo tamaño y salta a la que necesita, como el `fseek` del apartado 6.

## La grieta

El `FILE` es una ficha de la biblioteca de C, pero no es quien habla con el disco: por debajo, `fopen`, `fflush` y `fclose` piden al sistema operativo que abra, escriba y cierre, con números de archivo (el descriptor 3 que el visualizador enseña en `f`) y llamadas al sistema. ¿Qué hay entre un programa de C y el sistema que lo ejecuta, y qué hace el compilador con lo que escribes antes de que llegue ahí? Es la parte IV, C por dentro, que empieza en el capítulo 17.

## Ejercicios

1. **Añadir.** Después de ejecutar el programa del apartado 1, abre `notas.txt` con `"a"` y escribe `Carla 9.25`. ¿Cuántas líneas tiene el archivo? ¿Y si lo abres con `"w"`?

2. **Avisar.** Escribe un programa que abra `notas.txt` para leer, compruebe el `NULL` y, si falla, escriba el error con `perror` y termine con el código 1. Pruébalo en una carpeta donde no esté.

3. **Contar caracteres.** Con `fgetc`, cuenta cuántos caracteres y cuántas líneas tiene `notas.txt` (el del apartado 2). ¿Por qué la variable que recibe lo que devuelve `fgetc` tiene que ser `int` y no `char`?

4. **Un array corto.** Cambia `linea` del apartado 2 a `char linea[8]`. ¿Cuántas «líneas» cuenta ahora? ¿Por qué?

5. **Copiar.** Escribe un programa que copie `notas.txt` en `copia.txt` línea a línea, con `fgets` y `fputs`. ¿Miden lo mismo?

6. **Sin `fclose`.** Quita el `fclose` del apartado 1. ¿Queda algo en el disco? ¿Por qué aquí sí y en el apartado 5 no?

::::{div}
:class: afondo
7. **Texto contra binario.** Escribe las dos notas del apartado 6 como texto, con `fprintf(f, "%s %.1f\n", …)`. ¿Cuánto mide el archivo de texto? ¿Y el binario? ¿Cuál se puede leer en otro ordenador sin sorpresas?

8. **El tamaño.** Con `fseek(f, 0, SEEK_END)` y `ftell(f)`, calcula cuánto mide `notas.bin`, y cuántos registros tiene sin leerlos.
::::

## Solucionario

1. Con `"a"`, lo nuevo va al final: 3 líneas, `Ana 8.5`, `Biel 7` y `Carla 9.25`. Con `"w"`, el archivo se vacía al abrirlo y queda solo `Carla 9.25`.
2. `FILE *f = fopen("notas.txt", "r"); if (f == NULL) { perror("notas.txt"); return 1; }`. En una carpeta sin el archivo escribe `notas.txt: No such file or directory` y termina con el código 1.
3. `int c, caracteres = 0, lineas = 0; while ((c = fgetc(f)) != EOF) { caracteres++; if (c == '\n') lineas++; }` da 26 caracteres y 3 líneas. `fgetc` devuelve un `int`: cualquier byte, de 0 a 255, o `EOF`, que es −1 y no es ninguno de ellos. En un `char` con signo, el byte 255 se confundiría con `EOF` y la lectura pararía antes de tiempo; en uno sin signo, `EOF` no se podría guardar y el bucle no pararía nunca.
4. Cuenta 5. `fgets` lee como mucho 7 caracteres y el cero. «Ana 8.5↵» tiene 8, así que llega en dos trozos: `Ana 8.5` y, solo, el salto de línea. «Biel 7↵» cabe justo. «Carla 9.25↵» llega como `Carla 9` y `.25↵`. Para contar líneas de verdad, hay que mirar si cada trozo acaba en `'\n'`.
5. `while (fgets(linea, sizeof linea, origen) != NULL) fputs(linea, copia);`, con los dos archivos abiertos y cerrados. Los dos miden 26 bytes.
6. Sí: al volver de `main`, la biblioteca vacía y cierra los archivos abiertos, y `notas.txt` tiene sus dos líneas. En el apartado 5, el programa muere por una señal y no vuelve de `main`. Aun así, conviene cerrar cada archivo en cuanto se termina con él: hay un límite de archivos abiertos a la vez, y un error al escribir puede no verse hasta que `fclose` lo devuelve.

::::{div}
:class: afondo
7. El de texto mide 17 bytes, `Ana 8.5↵Biel 7.0↵`, y el binario 32. Aquí gana el texto, porque los números son cortos y los nombres no ocupan sus 8 bytes. Y el de texto lo lee igual cualquier programa en cualquier ordenador; el binario solo uno que tenga el mismo `struct`, con los mismos tamaños, el mismo relleno y el mismo orden de bytes.
8. `fseek(f, 0, SEEK_END); long tam = ftell(f);` da 32, y 32 / `sizeof(struct nota)` = 2 registros. La solución completa está en [`comprobaciones/16-archivos-h.c`](https://github.com/achanesespigares/c-acinstitut/blob/main/comprobaciones/16-archivos-h.c).
::::
