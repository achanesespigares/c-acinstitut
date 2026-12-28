---
title: "Rendimiento: la caché y medir"
subtitle: Cuánto tarda un programa, y por qué
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

El capítulo 24 deja los programas haciendo lo que deben, con pruebas que lo comprueban cada vez. Falta otra pregunta: cuánto tardan. El capítulo 21 enseñó una parte de la respuesta: con `-O2`, GCC hace el mismo trabajo con muchas menos instrucciones.

Pero el tiempo no depende solo de las instrucciones. Cada dato que el programa lee tiene que llegar desde la memoria, y la memoria es mucho más lenta que el procesador. Dos programas con las mismas instrucciones pueden tardar uno cinco veces más que el otro, solo por el orden en que leen los datos.

## La pregunta

¿Cómo se mide lo que tarda un programa sin engañarse? ¿Qué parte del programa se lleva el tiempo? ¿Por qué tarda distinto leer los mismos datos en otro orden? ¿Y qué puede hacer quien escribe el programa?

## La idea

**Medir** es mirar el reloj antes y después de un trozo de programa. Para eso está `clock_gettime(CLOCK_MONOTONIC, &t)`, de `<time.h>`: un reloj que no salta si alguien cambia la hora del ordenador. Pero cada medida sale un poco distinta, porque el ordenador hace otras cosas a la vez.

**Contar** es otra manera de mirar. **Cachegrind**, una herramienta de Valgrind (capítulo 23), ejecuta el programa simulando el procesador. Cuenta cuántas instrucciones ejecuta cada línea y cuántas veces un dato no estaba donde se esperaba. Va mucho más despacio que el programa solo, pero sus cuentas salen siempre iguales.

Lo que cuenta Cachegrind es la **caché**: una memoria pequeña y muy rápida, junto al procesador, que guarda copias de los datos usados hace poco. Cuando el programa lee un dato que está en la caché, es un **acierto**, y casi no tarda nada. Cuando no está, es un **fallo**: el procesador espera a que llegue de la memoria. La caché no trae los datos de uno en uno, sino en bloques de bytes seguidos, las **líneas de caché**, que hoy suelen ser de 64 bytes. Leer un `int` trae también los 15 de al lado.

De ahí sale la regla de este capítulo: un programa va rápido si usa los datos que están juntos en la memoria, y si vuelve a usar pronto los que acaba de usar.

## Construcción

Los visualizadores de este capítulo enseñan el programa con dos columnas a la izquierda de cada línea, que salen de Cachegrind:

- **instr.**, las instrucciones que ha ejecutado esa línea.
- **L1**, los fallos en la caché L1 de datos, la más pequeña y más cercana: las veces que un dato que ha leído o escrito no estaba en ella. Cuantos más fallos, más oscura.
- **últ.**, en algunos visualizadores, los fallos en la última caché, la más grande.

Las cuentas son cortas: `4,19 M` son unos 4,19 millones, y `65,5 k`, unos 65 500. La narración dice los números exactos.

Debajo, la terminal. Primero sale lo que escribe el programa ejecutado solo, como siempre, con las medidas de tiempo que hace el propio programa en amarillo. Son de verdad, del ordenador que ha hecho el libro, y en el tuyo saldrán otras. Después sale el resumen de Cachegrind, que cuenta el programa entero, con la biblioteca de C.

Para que las cuentas salgan iguales en cualquier ordenador, Cachegrind simula siempre la misma caché: una L1 de datos de 32 KiB, con líneas de 64 bytes, y una última caché de 8 MiB. Muchos procesadores de hoy tienen cachés parecidas.

### 1 · Medir y contar

:::{tip} Predice
`es_primo` prueba a dividir `n` entre todos los números de 2 a `n - 1`. ¿Qué línea crees que se lleva más tiempo? ¿Saldrán iguales las tres medidas?
:::

```c
#include <stdio.h>
#include <time.h>

int es_primo(int n) {
    if (n < 2)
        return 0;
    for (int d = 2; d < n; d++)
        if (n % d == 0)
            return 0;
    return 1;
}

int cuenta_primos(int hasta) {
    int cuenta = 0;
    for (int n = 0; n < hasta; n++)
        cuenta += es_primo(n);
    return cuenta;
}

double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    for (int vez = 1; vez <= 3; vez++) {
        double t0 = ahora();
        int c = cuenta_primos(20000);
        double t1 = ahora();
        printf("%d primos por debajo de 20000\n", c);
        printf("~ vez %d: %.2f ms\n", vez, (t1 - t0) * 1e3);
    }
    return 0;
}
```

```{anywidget} ../widgets/rendimiento.mjs
{"archivo":"datos/rendimiento/25-rendimiento-1.json","config":{"etiqueta":"medir","idea":"Las tres medidas del reloj no coinciden; las cuentas de Cachegrind, siempre. Y dicen dónde se va el tiempo: casi todo, en dos líneas.","titulo":"Contar primos","lineas":[7,8],"ejecuciones":[{"nombre":"Como siempre"}],"notas":{"1":"Las dos líneas de arriba son el bucle de <code>es_primo</code>: la comparación <code>d &lt; n</code> y la división de <code>n % d</code>, unos 64 millones de veces cada una, sumando las tres cuentas. No hay fallos de caché: el programa solo usa unas pocas variables, que caben de sobra."}}}
```

El programa cuenta los primos que hay por debajo de 20 000 tres veces seguidas, y mide cada una. Las tres dan 2262, pero los tiempos no coinciden del todo: el ordenador hace otras cosas a la vez, y el procesador puede cambiar de velocidad. Por eso una sola medida no basta. Se repite, y se mira cuánto varía.

Cachegrind no mide tiempo: cuenta. La línea 8, la división, se lleva el 60 % de las instrucciones del programa, y la línea 7, el bucle, casi todo lo demás. Eso es lo que hace un **perfilador** (en inglés, *profiler*): decir dónde se va el trabajo. Medir dice cuánto tarda; contar dice dónde. Para ir más deprisa, hay que tocar esas dos líneas, y no las demás (ejercicio 1).

### 2 · La caché: por filas o por columnas

:::{tip} Predice
`por_filas` y `por_columnas` suman los mismos 1 048 576 números, con las mismas instrucciones. ¿Tardarán lo mismo?
:::

```c
#include <stdio.h>
#include <time.h>

#define N 1024

static int m[N][N];

long por_filas(void) {
    long s = 0;
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++)
            s += m[i][j];
    return s;
}

long por_columnas(void) {
    long s = 0;
    for (int j = 0; j < N; j++)
        for (int i = 0; i < N; i++)
            s += m[i][j];
    return s;
}

double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++)
            m[i][j] = 1;
    double t0 = ahora();
    long a = por_filas();
    double t1 = ahora();
    long b = por_columnas();
    double t2 = ahora();
    printf("por filas: %ld\npor columnas: %ld\n", a, b);
    printf("~ por_filas: %.2f ms\n", (t1 - t0) * 1e3);
    printf("~ por_columnas: %.2f ms\n", (t2 - t1) * 1e3);
    return 0;
}
```

```{anywidget} ../widgets/rendimiento.mjs
{"archivo":"datos/rendimiento/25-rendimiento-2.json","config":{"etiqueta":"caché","idea":"Las mismas instrucciones, y dieciséis veces más fallos. Por columnas, cada número está 4 KiB más allá del anterior, en otra línea de caché.","titulo":"Filas y columnas","lineas":[12,20],"ejecuciones":[{"nombre":"Como siempre"}],"notas":{"1":"Por filas, un fallo trae una línea de 64 bytes con 16 <code>int</code>: uno se lee de la memoria y los 15 siguientes ya están. Por columnas, cuando el bucle vuelve a una fila, la línea que trajo ya no está: en la L1 solo caben 512 líneas, y el bucle ha pasado por 1024 filas."}}}
```

Una matriz `int m[N][N]` es un array de `N` filas, y cada fila es un array de `N` `int`. Como cualquier array (capítulo 7), todo está seguido en la memoria, una fila detrás de otra: `m[0][0]`, `m[0][1]`, …, `m[0][1023]`, y después `m[1][0]`. Cada fila son 4096 bytes.

`por_filas` lee los números en ese orden. El primero falla, y la caché trae una línea entera, 64 bytes: ese número y los 15 siguientes, que ya no fallan. Son 65 536 fallos en 1 048 576 lecturas, uno de cada 16.

`por_columnas` lee `m[0][0]`, `m[1][0]`, `m[2][0]`…, cada uno 4096 bytes más allá del anterior, en otra línea. Cuando vuelve a la fila 0 a por `m[0][1]`, han pasado 1023 líneas más, y la que trajo ya no está: la L1 es de 32 KiB, 512 líneas. Falla las 1 048 576 veces.

Las instrucciones son las mismas en las dos funciones. El tiempo, no: por columnas tarda varias veces más, aunque no dieciséis, porque el procesador de verdad ayuda (apartado 7).

### 3 · Lo que cabe y lo que no

:::{tip} Predice
`salta` hace 4 194 304 lecturas saltando por un array, de 1031 en 1031. ¿Tardará lo mismo con un array de 16 KiB que con uno de 64 MiB?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

#define LECTURAS 4194304

long salta(const int *v, int n) {
    long s = 0;
    int j = 0;
    for (int k = 0; k < LECTURAS; k++) {
        s += v[j];
        j = (j + 1031) & (n - 1);
    }
    return s;
}

double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    int *v = malloc(N * sizeof(int));
    if (v == NULL)
        return 1;
    for (int i = 0; i < N; i++)
        v[i] = 1;
    double t0 = ahora();
    long s = salta(v, N);
    double t1 = ahora();
    printf("%d int (%zu KiB): %ld lecturas\n", N, N * sizeof(int) / 1024, s);
    printf("~ salta: %.2f ms\n", (t1 - t0) * 1e3);
    free(v);
    return 0;
}
```

```{anywidget} ../widgets/rendimiento.mjs
{"archivo":"datos/rendimiento/25-rendimiento-3.json","config":{"etiqueta":"tamaño","idea":"Las mismas lecturas, con arrays de tres tamaños. Si cabe en la L1, no falla nunca; si no cabe, falla siempre. Y si tampoco cabe en la última caché, va a la memoria cada vez.","titulo":"Saltar por un array","ultima":true,"lineas":[11],"ejecuciones":[{"nombre":"16 KiB","opciones":["-DN=4096"]},{"nombre":"4 MiB","opciones":["-DN=1048576"]},{"nombre":"64 MiB","opciones":["-DN=16777216"]}],"notas":{"1":"El array entero, 16 KiB, cabe en la L1 de 32 KiB. Lo trajo a la caché el bucle que lo rellena, y ya no se va.","2":"4 MiB no caben en la L1, pero sí en la última caché, de 8 MiB: cada lectura falla en la L1 y acierta en la última.","3":"64 MiB no caben en ninguna caché: casi todas las lecturas fallan en las dos y van a la memoria."}}}
```

`N` no está en el programa: llega al compilar, con `-DN=4096`, que define la macro `N` como si hubiera un `#define` (capítulo 17). Como `n` es una potencia de 2, `& (n - 1)` da lo mismo que el resto de dividir entre `n`, y es más rápido: la máscara se queda con los bits de abajo (capítulo 18). El salto de 1031 `int` lleva cada lectura a otra línea de caché, lejos de la anterior.

Con 16 KiB, el array entero cabe en la L1, y la línea 11 no falla nunca. Con 4 MiB, ya no cabe: falla en cada lectura, 4 194 304 veces, pero el dato está en la última caché, que es más lenta que la L1 y mucho más rápida que la memoria. Con 64 MiB, tampoco cabe en la última: casi todas las lecturas van a la memoria. El tiempo crece con cada paso, y con 64 MiB es varias veces el de 16 KiB.

Lo que importa no es cuánta memoria usa el programa, sino cuánta usa **a la vez**. Si lo que recorre una y otra vez cabe en la caché, va rápido.

### 4 · Un array y una lista

:::{tip} Predice
`suma_array` y `suma_lista` suman 100 000 unos. En la lista, los nodos están enlazados en desorden. ¿Cuál fallará más?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

#define N 100000

struct nodo {
    int valor;
    struct nodo *sig;
};

long suma_array(const int *v) {
    long s = 0;
    for (int i = 0; i < N; i++)
        s += v[i];
    return s;
}

long suma_lista(const struct nodo *p) {
    long s = 0;
    for (; p != NULL; p = p->sig)
        s += p->valor;
    return s;
}

double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    static int v[N];
    static struct nodo *nodos[N];
    for (int i = 0; i < N; i++) {
        v[i] = 1;
        nodos[i] = malloc(sizeof(struct nodo));
        nodos[i]->valor = 1;
    }
    srand(1);
    for (int i = N - 1; i > 0; i--) {
        int j = rand() % (i + 1);
        struct nodo *t = nodos[i];
        nodos[i] = nodos[j];
        nodos[j] = t;
    }
    for (int i = 0; i < N - 1; i++)
        nodos[i]->sig = nodos[i + 1];
    nodos[N - 1]->sig = NULL;
    double t0 = ahora();
    long a = suma_array(v);
    double t1 = ahora();
    long b = suma_lista(nodos[0]);
    double t2 = ahora();
    printf("array %ld, lista %ld\n", a, b);
    printf("~ suma_array: %.3f ms\n", (t1 - t0) * 1e3);
    printf("~ suma_lista: %.3f ms\n", (t2 - t1) * 1e3);
    for (int i = 0; i < N; i++)
        free(nodos[i]);
    return 0;
}
```

```{anywidget} ../widgets/rendimiento.mjs
{"archivo":"datos/rendimiento/25-rendimiento-4.json","config":{"etiqueta":"lista","idea":"El array falla una vez cada 16 números. La lista, casi una vez por nodo: cada uno está en otro sitio de la memoria.","titulo":"Seguir punteros","lineas":[15,22],"ejecuciones":[{"nombre":"Como siempre"}],"notas":{"1":"Los otros fallos son de <code>main</code>, que crea los nodos, los baraja y los enlaza. La lista, además, no puede adelantarse: hasta que no llega el nodo, no se sabe dónde está el siguiente."}}}
```

Los 100 000 `int` del array están seguidos, y `suma_array` falla 6250 veces, una cada 16. Los nodos de la lista los reserva `malloc` uno a uno (capítulo 10), y `main` los enlaza en un orden al azar, como quedan después de muchas altas y bajas. `suma_lista` salta de un sitio a otro de la memoria, y falla 99 507 veces, casi una por nodo.

El tiempo dice lo mismo: la lista tarda muchas veces lo que el array. Por eso, si se puede elegir, un array suele ir más rápido que una lista, aunque meter un elemento en medio cueste más (capítulo 11).

### 5 · Lo que hace el optimizador, y lo que no

:::{tip} Predice
Con `-O2`, GCC hace `suma` con muchas menos instrucciones (capítulo 21). ¿También con menos fallos de caché?
:::

```c
#include <stdio.h>
#include <time.h>

#define N 1048576

static int v[N];

long suma(const int *a, int n) {
    long s = 0;
    for (int i = 0; i < n; i++)
        s += a[i];
    return s;
}

double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    for (int i = 0; i < N; i++)
        v[i] = 1;
    double t0 = ahora();
    long s = suma(v, N);
    double t1 = ahora();
    printf("suma %ld\n", s);
    printf("~ suma: %.3f ms\n", (t1 - t0) * 1e3);
    return 0;
}
```

```{anywidget} ../widgets/rendimiento.mjs
{"archivo":"datos/rendimiento/25-rendimiento-5.json","config":{"etiqueta":"-O2","idea":"Con -O2, las instrucciones bajan a menos de un tercio. Los fallos de caché siguen siendo exactamente los mismos: los datos son los mismos, y están en el mismo sitio.","titulo":"Optimizar no basta","lineas":[11],"ejecuciones":[{"nombre":"-O0"},{"nombre":"-O2","opciones":["-O2"]}],"notas":{"2":"Con <code>-O2</code>, GCC lee los <code>int</code> de cuatro en cuatro con instrucciones vectoriales (capítulo 21): por eso hay cuatro veces menos accesos. Pero las líneas de caché que hay que traer son las mismas: 4 MiB entre 64 bytes, 65 536."}}}
```

Con `-O0`, la línea 11 ejecuta 8 388 608 instrucciones; con `-O2`, 2 359 296, y tarda bastante menos. Pero falla 65 536 veces en los dos casos: el array tiene 4 MiB, y hay que traer sus 65 536 líneas de caché una vez, se lean como se lean.

El optimizador cambia las instrucciones. Dónde están los datos lo decide quien escribe el programa: la matriz, el array o la lista, el orden de los bucles, lo que va dentro de cada `struct`.

::::{div}
:class: afondo
### 6 · Solo lo que hace falta

:::{tip} Predice
Las dos funciones hacen la media de 100 000 coordenadas `x`. Una las lee de un array de `struct punto`; la otra, de un array de `double`. ¿Cuál fallará más?
:::

```c
#include <stdio.h>
#include <time.h>

#define N 100000

struct punto {
    double x, y, z, peso;
    char nombre[32];
};

static struct punto puntos[N];
static double xs[N];

double media_x_structs(void) {
    double s = 0;
    for (int i = 0; i < N; i++)
        s += puntos[i].x;
    return s / N;
}

double media_x_array(void) {
    double s = 0;
    for (int i = 0; i < N; i++)
        s += xs[i];
    return s / N;
}

double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    for (int i = 0; i < N; i++) {
        puntos[i].x = 2;
        xs[i] = 2;
    }
    double t0 = ahora();
    double a = media_x_structs();
    double t1 = ahora();
    double b = media_x_array();
    double t2 = ahora();
    printf("struct punto: %zu bytes\nmedias: %g %g\n", sizeof(struct punto), a, b);
    printf("~ media_x_structs: %.3f ms\n", (t1 - t0) * 1e3);
    printf("~ media_x_array: %.3f ms\n", (t2 - t1) * 1e3);
    return 0;
}
```

```{anywidget} ../widgets/rendimiento.mjs
{"archivo":"datos/rendimiento/25-rendimiento-6.json","config":{"etiqueta":"struct","idea":"Un struct punto ocupa 64 bytes, una línea de caché entera, y la media solo usa 8. Con los x en un array aparte, cada línea trae 8 que sirven.","titulo":"Structs o arrays","lineas":[17,24],"ejecuciones":[{"nombre":"Como siempre"}],"notas":{"1":"Las dos funciones ejecutan casi las mismas instrucciones: la diferencia está en las líneas de caché que traen."}}}
```

Cada `struct punto` ocupa 64 bytes (capítulo 9), justo una línea de caché. `media_x_structs` solo usa el campo `x`, 8 bytes, pero cada lectura trae una línea entera: 100 000 fallos, uno por punto, y 56 de cada 64 bytes traídos no sirven para nada.

`media_x_array` lee los mismos 100 000 `double` de un array donde están seguidos: cada línea trae 8, y falla 12 500 veces, ocho veces menos.

Guardar cada campo en su propio array se llama **struct de arrays**, frente al **array de structs** de siempre. No siempre es mejor: si el programa usa todos los campos de cada punto, el array de structs los tiene juntos. Depende de qué datos se usan a la vez.

### 7 · El procesador de verdad

Cachegrind simula una caché sencilla. Su propio manual avisa de que es básica y de que seguramente no se comporta como un procesador moderno. Lo más importante que le falta es el **prefetcher**: el procesador ve que el programa lee posiciones seguidas, o separadas siempre por el mismo salto, y trae las siguientes líneas antes de que se las pidan. Pero el prefetcher no pasa de una página de memoria a otra, y un salto de 4 KiB lo deja sin nada que adelantar: por eso `salta`, en el apartado 3, salta tan lejos. Por columnas, el apartado 2 también salta 4 KiB cada vez. Si no tarda dieciséis veces más, es porque el procesador de verdad no se queda parado en cada fallo: sigue con otras instrucciones y espera varias líneas a la vez.

Para contar lo que pasa en el procesador de verdad, Linux tiene `perf`, que lee sus contadores de fallos, de instrucciones y de saltos. Cachegrind también puede simular cómo adivina el procesador el camino de cada `if`, con `--branch-sim=yes` (ejercicio 8).

Y una última regla, la más importante: medir antes de cambiar nada. Casi siempre, el tiempo se va en unas pocas líneas, como en el apartado 1, y no son las que uno esperaba.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Medir un trozo | `clock_gettime(CLOCK_MONOTONIC, &t)` antes y después | `time.perf_counter()` antes y después | `let t = Instant::now();` y después `t.elapsed()` |
| Una tabla de números | `int m[N][N]`: todos seguidos | Una lista de listas: cada lista guarda referencias, 8 bytes cada una, a objetos que están en otro sitio | `Vec<i32>`: seguidos; `Vec<Vec<i32>>`: cada fila en otro sitio del montón |

Comprobado con Python 3.13 y Rust 1.97. En Python, una lista de 1000 elementos ocupa 8056 bytes, 8 por referencia, y cada entero es un objeto de al menos 28 bytes. En Rust, un `Vec<i32>` son 24 bytes (dirección, longitud y capacidad), y sus números están en el montón.
:::

## Conexiones

- El capítulo 7 enseñó que un array, y una matriz, son bytes seguidos. Este capítulo enseña por qué eso importa tanto.
- El capítulo 21 enseñó lo que hace el optimizador. El apartado 5 enseña lo que no puede hacer.
- El capítulo 26 cuenta las palabras de un libro entero: hará falta una tabla hash rápida, y medirla.

## La grieta

Ya se sabe escribir C, depurarlo, vigilarlo, probarlo y medirlo, cada cosa por separado y con programas pequeños. Falta juntarlo todo en un programa de verdad: leer un libro entero de un archivo, partirlo en palabras, contarlas en una tabla hash que crezca sola, ordenarlas, liberar toda la memoria sin fugas, y comprobar que va rápido. Es el primer proyecto, el capítulo 26: *Contar las palabras de un libro de dominio público*.

## Ejercicios

1. **Hasta la raíz.** En el apartado 1, cambia `d < n` por `d * d <= n`: si `n` tiene un divisor, alguno es menor o igual que su raíz. ¿Sigue saliendo 2262? ¿Cuántas instrucciones ejecuta ahora la línea 8?

2. **Rellenar por columnas.** En el `main` del apartado 2, cambia `m[i][j] = 1;` por `m[j][i] = 1;`. ¿Cuántos fallos tiene ahora esa línea?

3. **Con `long`.** Cambia `static int m[N][N];` por `static long m[N][N];` en el apartado 2. ¿Cuántos fallos tienen ahora `por_filas` y `por_columnas`?

4. **Una lista en orden.** En el apartado 4, quita el bucle que baraja los nodos (el de `srand` y `rand`). ¿Cuántos fallos tiene ahora la línea 22?

5. **Tu línea de caché.** ¿Cuántos bytes tiene una línea de caché en tu ordenador? Pregúntaselo con `getconf LEVEL1_DCACHE_LINESIZE`.

6. **Un punto más pequeño.** En el apartado 6, quita el campo `nombre` de `struct punto`. ¿Cuántos bytes ocupa ahora, y cuántos fallos tiene la línea 17?

::::{div}
:class: afondo
7. **El optimizador cambia el orden.** Compila el apartado 2 con `-O2` y con `-O3`. ¿Cuántos fallos tiene `por_columnas` con cada uno? ¿Cuánto tarda?

8. **Adivinar el camino.** Este programa suma los números de un array que son mayores o iguales que 128. Ejecútalo con `valgrind --tool=cachegrind --branch-sim=yes`, con el array desordenado y ordenado con `qsort` (capítulo 15). ¿Cuántas veces se equivoca el procesador simulado en el `if`?

   ```c
   long s = 0;
   for (int i = 0; i < N; i++)
       if (v[i] >= 128)
           s += v[i];
   ```
::::

## Solucionario

1. Sí, 2262. La línea 8 pasa de 382 816 242 instrucciones a 5 422 950, setenta veces menos, y cada vuelta tarda menos de 1 ms en lugar de unos 35. Cuando no hay divisor hasta la raíz, ya no lo habrá después: un número primo cerca de 20 000 deja de probar en 141 en lugar de seguir casi hasta 20 000.
2. La línea 33 falla ahora 1 048 576 veces al escribir, una por cada `int`, en lugar de 65 536. Rellenar por columnas tiene el mismo problema que sumar por columnas: escribir también trae la línea entera a la caché.
3. Un `long` ocupa 8 bytes, y en una línea de 64 caben 8: `por_filas` falla 131 072 veces, el doble que antes. `por_columnas` sigue fallando en cada lectura, 1 048 576 veces.
4. 50 001 fallos, la mitad que antes. `malloc` reserva los nodos uno detrás de otro, en trozos de 32 bytes (capítulo 20), y en cada línea de caché caben dos. Y la lista va casi tan rápida como el array.
5. 64 bytes en el ordenador del libro, y en casi todos los ordenadores de hoy.
6. Ocupa 32 bytes, y en una línea caben dos puntos: la línea 17 falla 50 000 veces, la mitad que antes, pero aún cuatro veces más que el array de `double`.

::::{div}
:class: afondo
7. Con `-O2`, `por_columnas` falla 262 144 veces: GCC lee cuatro columnas a la vez, 16 bytes con una instrucción vectorial, y cada línea que trae le sirve para cuatro números. Con `-O3`, 65 536, como por filas, y tarda lo mismo: GCC ha intercambiado los dos bucles. Lo hace `-floop-interchange`, que `-O3` activa. No conviene contar con ello: el optimizador solo cambia el orden cuando puede demostrar que el resultado es el mismo.
8. Desordenado, el `if` se equivoca unas 50 000 veces de 100 000, la mitad: los números son al azar, y no hay forma de adivinar. Ordenado, solo unas pocas veces: primero van todos los menores que 128 y después todos los demás, y el procesador acierta casi siempre. El número exacto puede cambiar un poco de un ordenador a otro: en el del libro salen 49 985 errores, y en el que comprueba el libro en GitHub, 49 986. En un procesador de verdad, cada error cuesta tiempo: en el ordenador del libro, con el array ordenado, el bucle tarda bastante menos, aunque hace las mismas cuentas.
::::
