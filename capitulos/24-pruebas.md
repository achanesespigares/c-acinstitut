---
title: Probar un programa en C
subtitle: Que el ordenador compruebe cada caso
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

Las herramientas del capítulo 23 solo ven lo que pasa en la ejecución que vigilan. La lista vacía del capítulo 22 rompía `ultimo` solo si alguien llamaba a `ultimo` con una lista vacía. Un error en una rama que nadie recorre no da ninguna señal, ni con ASan ni con Valgrind.

Hasta ahora, cada programa del libro se probaba a mano: se ejecuta, se mira lo que escribe y se decide si está bien. Con un programa grande, o con cada cambio, eso ya no se puede hacer.

## La pregunta

¿Cómo se comprueba, sin mirar a ojo, que una función hace lo que debe? ¿Qué casos hay que probar? ¿Cómo se sabe qué partes del programa no ha probado nadie? ¿Y qué pasa cuando se prueba con datos que no ha elegido nadie?

## La idea

Una **prueba** es un trozo de programa que llama a una función con unos datos y comprueba que devuelve lo que debe. Un programa de pruebas hace muchas, una detrás de otra, cuenta las que fallan y termina con un código de salida que lo dice: 0 si todo ha ido bien, otro número si no. Así lo puede ejecutar otro programa, sin que nadie mire.

Tres herramientas ayudan:

- **`assert`**, de `<assert.h>`, comprueba una condición dentro de la propia función, y si no se cumple, para el programa;
- **gcov** cuenta cuántas veces se ha ejecutado cada línea: lo que no ha ejecutado ninguna prueba, no está probado;
- los **sanitizers** del capítulo 23, con las pruebas a la vez: las pruebas recorren los casos, y ASan y UBSan vigilan cada uno.

## Construcción

En este capítulo, cada programa lleva sus pruebas en `main`. Para escribirlas cómodas, todos empiezan con lo mismo, justo debajo de la función que prueban:

```c
static int fallos = 0;

static void comprueba(int ok, const char *que) {
    printf("%s %s\n", ok ? "ok    " : "FALLA ", que);
    if (!ok)
        fallos++;
}

#define COMPRUEBA(e) comprueba((e), #e)
```

`COMPRUEBA(es_bisiesto(2024) == 1)` calcula la expresión y escribe `ok` o `FALLA` seguido de la expresión tal cual la has escrito: el `#e` de la macro la convierte en texto (el preprocesador, capítulo 17). Al final, `main` escribe cuántas han fallado y devuelve `fallos != 0`: 0 si todas pasan, 1 si no.

Los visualizadores enseñan el programa con, a la izquierda de cada línea, las veces que se ha ejecutado, según gcov. Las líneas que no ha ejecutado ninguna prueba salen en ocre con `#####`, como las marca gcov; un `*` dice que una parte de la línea no se ha ejecutado nunca; un `-`, que la línea no tiene código. Para contar, GCC compila el programa con `--coverage`, que añade un contador a cada trozo, y el programa guarda los contadores al terminar, en `programa.gcda`. Debajo, la terminal con las pruebas, en verde las que pasan y en rojo las que fallan, y el resumen de gcov. Algunos visualizadores comparan dos maneras de compilar: elígelas con los botones.

### 1 · Una prueba es un programa

:::{tip} Predice
Un año es bisiesto si es múltiplo de 4, salvo los múltiplos de 100, que solo lo son si también son múltiplos de 400. ¿Qué prueba fallará?
:::

```c
#include <stdio.h>

int es_bisiesto(int a) {
    return a % 4 == 0;
}

static int fallos = 0;

static void comprueba(int ok, const char *que) {
    printf("%s %s\n", ok ? "ok    " : "FALLA ", que);
    if (!ok)
        fallos++;
}

#define COMPRUEBA(e) comprueba((e), #e)

int main(void) {
    COMPRUEBA(es_bisiesto(2024) == 1);
    COMPRUEBA(es_bisiesto(2023) == 0);
    COMPRUEBA(es_bisiesto(1900) == 0);
    COMPRUEBA(es_bisiesto(2000) == 1);
    printf("%d fallos\n", fallos);
    return fallos != 0;
}
```

```{anywidget} ../widgets/pruebas.mjs
{"archivo":"datos/pruebas/24-pruebas-1.json","config":{"etiqueta":"pruebas","idea":"Cuatro pruebas, cada una con un caso y su respuesta. Una falla: el ordenador lo ha comprobado solo, y el código de salida lo dice.","titulo":"¿Es bisiesto 1900?","ejecuciones":[{"nombre":"Pruebas"}],"notas":{"1":"Todas las líneas se han ejecutado, y aun así una prueba falla: que una línea se ejecute no quiere decir que haga lo que debe."}}}
```

`es_bisiesto` solo mira si el año es múltiplo de 4, y 1900 lo es. La prueba `es_bisiesto(1900) == 0` falla, y el programa termina con el código 1. Nadie ha tenido que mirar la salida: el código de salida ya dice que algo va mal.

Las pruebas no dicen dónde está el error, pero dicen con qué caso falla, y ese caso es justo el que hace falta para buscarlo con gdb (capítulo 22). Y se quedan escritas: cada vez que cambies `es_bisiesto`, las vuelves a ejecutar en un segundo.

### 2 · Lo que nadie ha probado

:::{tip} Predice
Esta `es_bisiesto` ya tiene en cuenta los 100 y los 400. Con estas dos pruebas, ¿qué líneas no se ejecutan nunca?
:::

```c
#include <stdio.h>

int es_bisiesto(int a) {
    if (a % 400 == 0)
        return 1;
    if (a % 100 == 0)
        return 0;
    return a % 4 == 0;
}

static int fallos = 0;

static void comprueba(int ok, const char *que) {
    printf("%s %s\n", ok ? "ok    " : "FALLA ", que);
    if (!ok)
        fallos++;
}

#define COMPRUEBA(e) comprueba((e), #e)

int main(void) {
    COMPRUEBA(es_bisiesto(2024) == 1);
    COMPRUEBA(es_bisiesto(2023) == 0);
    printf("%d fallos\n", fallos);
    return fallos != 0;
}
```

```{anywidget} ../widgets/pruebas.mjs
{"archivo":"datos/pruebas/24-pruebas-2.json","config":{"etiqueta":"gcov","idea":"Las dos pruebas pasan, pero gcov dice que las líneas 5 y 7 no se han ejecutado nunca: los casos de los múltiplos de 400 y de 100 no los ha probado nadie.","titulo":"Lo que gcov ve","ejecuciones":[{"nombre":"Pruebas"}],"notas":{"1":"La línea 16 tampoco: <code>fallos++</code> solo se ejecuta si una prueba falla. Y la 14 lleva <code>*</code>: la parte de <code>\"FALLA \"</code> del <code>?:</code> no se ha usado nunca."}}}
```

Las dos pruebas pasan: `0 fallos` y código 0. Pero gcov dice que solo se ha ejecutado el 81,25 % de las líneas con código, y marca con `#####` las líneas 5 y 7: los dos `return` de los múltiplos de 400 y de 100. Esas líneas podrían estar mal, y nadie se enteraría. Con 1900 y 2000, se ejecutan las dos (ejercicio 1).

La cobertura dice qué **no** está probado. Lo contrario no vale: en el apartado 1, todas las líneas se ejecutaban y una prueba fallaba. Una línea ejecutada no es una línea correcta.

### 3 · `assert`: comprobar dentro

:::{tip} Predice
`media` empieza con `assert(n > 0)`. ¿Qué pasa con la tercera prueba? ¿Y si se compila con `-DNDEBUG`?
:::

```c
#include <assert.h>
#include <stdio.h>

int media(const int *v, int n) {
    assert(n > 0);
    int suma = 0;
    for (int i = 0; i < n; i++)
        suma = suma + v[i];
    return suma / n;
}

static int fallos = 0;

static void comprueba(int ok, const char *que) {
    printf("%s %s\n", ok ? "ok    " : "FALLA ", que);
    if (!ok)
        fallos++;
}

#define COMPRUEBA(e) comprueba((e), #e)

int main(void) {
    int notas[4] = {6, 8, 9, 9};
    COMPRUEBA(media(notas, 4) == 8);
    COMPRUEBA(media(notas, 1) == 6);
    COMPRUEBA(media(notas, 0) == 0);
    printf("%d fallos\n", fallos);
    return fallos != 0;
}
```

```{anywidget} ../widgets/pruebas.mjs
{"archivo":"datos/pruebas/24-pruebas-3.json","config":{"etiqueta":"assert","idea":"assert para el programa en cuanto no se cumple, y dice qué condición, en qué línea y en qué función. Con -DNDEBUG desaparece, y el error de verdad, dividir entre 0, mata el programa sin decir nada.","titulo":"Una media de cero notas","lineaSenal":9,"ejecuciones":[{"nombre":"Como siempre"},{"nombre":"Con -DNDEBUG","opciones":["-DNDEBUG"]}],"notas":{"1":"<code>programa: programa.c:5: media: Assertion `n &gt; 0' failed.</code> es todo lo que hace falta para empezar a buscar: el programa, el archivo, la línea, la función y la condición.","2":"Sin <code>assert</code>, <code>media</code> sigue con <code>n</code> valiendo 0 y llega a <code>suma / n</code>, en la línea 9. Dividir un entero entre 0 es comportamiento indefinido (capítulo 19); en x86-64, el procesador lo para con <code>SIGFPE</code>."}}}
```

`assert(n > 0)` dice lo que `media` necesita para funcionar: que haya alguna nota. Si no se cumple, `assert` escribe la condición, el archivo, la línea y la función, y para el programa con `abort` (`SIGABRT`). La tercera prueba no llega a escribir `FALLA`: el programa muere dentro de `media`.

Con **`-DNDEBUG`** (definir la macro `NDEBUG` al compilar), cada `assert` desaparece: no comprueba nada ni cuesta nada. Muchos programas se compilan así para darlos a otros. Entonces la tercera prueba llega a `suma / n` con `n` en 0, y el programa muere con `SIGFPE`, sin decir dónde. Un `assert` no arregla nada; solo hace que el error salga antes y con un mensaje. Y como puede desaparecer, la condición no debe cambiar nada (ejercicio 3).

En los dos casos, el programa muere antes de guardar los contadores, y gcov no tiene nada que contar.

### 4 · Los casos de los bordes

:::{tip} Predice
`cuenta_palabras` cuenta los espacios y suma 1. ¿Qué pruebas fallarán?
:::

```c
#include <stdio.h>

int cuenta_palabras(const char *s) {
    int n = 1;
    for (int i = 0; s[i] != '\0'; i++)
        if (s[i] == ' ')
            n++;
    return n;
}

static int fallos = 0;

static void comprueba(int ok, const char *que) {
    printf("%s %s\n", ok ? "ok    " : "FALLA ", que);
    if (!ok)
        fallos++;
}

#define COMPRUEBA(e) comprueba((e), #e)

int main(void) {
    COMPRUEBA(cuenta_palabras("hola") == 1);
    COMPRUEBA(cuenta_palabras("hola mundo") == 2);
    COMPRUEBA(cuenta_palabras("") == 0);
    COMPRUEBA(cuenta_palabras("hola  mundo") == 2);
    COMPRUEBA(cuenta_palabras(" hola ") == 1);
    printf("%d fallos\n", fallos);
    return fallos != 0;
}
```

```{anywidget} ../widgets/pruebas.mjs
{"archivo":"datos/pruebas/24-pruebas-4.json","config":{"etiqueta":"bordes","idea":"Con las frases normales, bien. Con la cadena vacía, dos espacios seguidos o espacios en los extremos, mal. Los errores viven en los bordes.","titulo":"Contar palabras","ejecuciones":[{"nombre":"Pruebas"}],"notas":{"1":"Cobertura completa, y tres fallos. Todas las líneas se han ejecutado; lo que falta es pensar en los casos raros."}}}
```

Las dos primeras pruebas pasan: con frases normales, contar espacios y sumar 1 funciona. Fallan las otras tres: la cadena vacía (no tiene palabras, pero sale 1), dos espacios seguidos (salen 3 palabras) y los espacios de los extremos (salen 3). Son los **casos borde**: el vacío, el que solo tiene uno, los extremos, lo repetido, el más grande que cabe. Ahí es donde se equivoca casi siempre el que escribe la función, porque piensa en el caso normal.

gcov dice que se ha ejecutado el 100 % de las líneas. No sirve de nada: lo que falta no son líneas, sino casos. Una manera de contar que lo arregla está en el ejercicio 2.

### 5 · Pruebas y sanitizers a la vez

:::{tip} Predice
`contiene` recorre hasta `i <= n`. Sin nada, ¿fallará alguna prueba? ¿Y con `-fsanitize=address,undefined`?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int contiene(const int *v, int n, int x) {
    for (int i = 0; i <= n; i++)
        if (v[i] == x)
            return 1;
    return 0;
}

static int fallos = 0;

static void comprueba(int ok, const char *que) {
    printf("%s %s\n", ok ? "ok    " : "FALLA ", que);
    if (!ok)
        fallos++;
}

#define COMPRUEBA(e) comprueba((e), #e)

int main(void) {
    int *v = malloc(3 * sizeof(int));
    if (v == NULL)
        return 1;
    v[0] = 10;
    v[1] = 20;
    v[2] = 30;
    COMPRUEBA(contiene(v, 3, 20) == 1);
    COMPRUEBA(contiene(v, 3, 99) == 0);
    free(v);
    printf("%d fallos\n", fallos);
    return fallos != 0;
}
```

```{anywidget} ../widgets/pruebas.mjs
{"archivo":"datos/pruebas/24-pruebas-5.json","config":{"etiqueta":"sanitizers","idea":"Sin nada, las dos pruebas pasan: leer v[3] no se nota. Con ASan, la segunda prueba para el programa en la lectura de más.","titulo":"Una prueba que pasa por suerte","ejecuciones":[{"nombre":"Sin nada"},{"nombre":"Con sanitizers","opciones":["-fsanitize=address,undefined"]}],"notas":{"1":"<code>contiene(v, 3, 99)</code> recorre las 3 casillas y una más, <code>v[3]</code>, que no es del bloque. Ahí no había un 99, y la prueba pasa por suerte.","2":"La primera prueba pasa sin problemas: encuentra el 20 en <code>v[1]</code> y no llega a <code>v[3]</code>. La segunda busca el 99 hasta el final, y ASan la para en <code>v[3]</code>: el bloque de 12 bytes se reservó en la línea 22."}}}
```

Sin nada, las dos pruebas pasan, y el programa dice `0 fallos`. Pero la segunda lee `v[3]`, fuera del bloque, y solo pasa porque ahí no había un 99. Con `-fsanitize=address,undefined`, ASan la para en la línea 6: `heap-buffer-overflow`, `READ of size 4`.

Por eso se recomienda ejecutar las pruebas con los sanitizers puestos: las pruebas recorren los casos, y los sanitizers vigilan cada acceso de cada caso. Una prueba que pasa por suerte se convierte en una que falla de verdad.

::::{div}
:class: afondo
### 6 · Pruebas al azar

:::{tip} Predice
`punto_medio` pasa las dos pruebas escritas a mano. Con mil parejas de números al azar, ¿cuántas veces saldrá un punto medio que no está entre los dos?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int punto_medio(int a, int b) {
    return (a + b) / 2;
}

static int fallos = 0;

static void comprueba(int ok, const char *que) {
    printf("%s %s\n", ok ? "ok    " : "FALLA ", que);
    if (!ok)
        fallos++;
}

#define COMPRUEBA(e) comprueba((e), #e)

int main(void) {
    COMPRUEBA(punto_medio(2, 8) == 5);
    COMPRUEBA(punto_medio(-4, 4) == 0);
    srand(1);
    int malos = 0;
    for (int k = 0; k < 1000; k++) {
        int a = rand(), b = rand();
        int m = punto_medio(a, b);
        int menor = a < b ? a : b, mayor = a < b ? b : a;
        if (m < menor || m > mayor)
            malos++;
    }
    COMPRUEBA(malos == 0);
    printf("%d de 1000 al azar mal\n", malos);
    printf("%d fallos\n", fallos);
    return fallos != 0;
}
```

```{anywidget} ../widgets/pruebas.mjs
{"archivo":"datos/pruebas/24-pruebas-6.json","config":{"etiqueta":"al azar","idea":"Las pruebas a mano usan números pequeños. Con números al azar, a + b se desborda la mitad de las veces. UBSan dice por qué.","titulo":"Un punto medio fuera","ejecuciones":[{"nombre":"Sin nada"},{"nombre":"Con UBSan","opciones":["-fsanitize=undefined"]}],"notas":{"1":"<code>rand()</code> da números de 0 a <code>RAND_MAX</code>, que con glibc es 2147483647, el mayor <code>int</code>. Con dos así, <code>a + b</code> no cabe en un <code>int</code> la mitad de las veces.","2":"El primer par que da <code>rand()</code> después de <code>srand(1)</code>, 1804289383 y 846930886, ya se desborda."}}}
```

Las pruebas a mano usan números pequeños, como `punto_medio(2, 8)`. Las pruebas **al azar** no eligen los datos: generan muchos y comprueban una propiedad que tiene que cumplirse siempre. Aquí, que el punto medio esté entre los dos números. Con mil parejas, falla en 501: `a + b` se desborda, da negativo (capítulo 19), y la mitad también. UBSan dice por qué: `signed integer overflow`, en la línea 5.

Con `srand(1)`, `rand()` da siempre la misma serie, así que el fallo se puede repetir y buscar. El arreglo clásico es `a + (b - a) / 2` (ejercicio 5).

### 7 · Probar en serio

Este capítulo escribe las pruebas a mano, con `COMPRUEBA`. En un proyecto de verdad se usa una biblioteca de pruebas, que hace lo mismo con más comodidades: separa las pruebas por funciones, dice en qué línea falló cada una y cuánto valía cada lado. La idea es la que has visto.

Las pruebas al azar tienen una versión automática, el *fuzzing*: un programa que genera entradas sin parar, mirando con la cobertura cuáles llegan a líneas nuevas, para quedarse con esas. Clang lo trae con `-fsanitize=fuzzer`; GCC no lo tiene (ejercicio 8). Y la cobertura puede contar también las ramas de cada `if`, con `gcov -b`.

Lo importante es que las pruebas se ejecuten siempre, solas. Este libro lo hace: en cada cambio, GitHub vuelve a compilar y ejecutar todos los programas, con GCC y gdb, y comprueba que dan exactamente lo mismo que la última vez. Si un cambio rompe algo de un capítulo anterior, se ve antes de publicarlo. Es una **prueba de regresión**: comprueba que lo que funcionaba sigue funcionando. El intérprete del [Laboratorio](laboratorio.md) se prueba de otra manera: cada programa del libro lo ejecutan él y GCC, y las dos trazas tienen que coincidir paso a paso. Comparar con un programa que se sabe correcto también es probar.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Comprobar dentro | `assert(n > 0)`; desaparece con `-DNDEBUG` | `assert n > 0`; desaparece con `python3 -O` | `assert!(n > 0)`, siempre; `debug_assert!(n > 0)` desaparece con `rustc -O` |
| Escribir pruebas | A mano, como aquí, o con una biblioteca | `unittest`, que viene con Python | `#[test]` encima de una función, y `cargo test` |
| Cuando falla | ``Assertion `n > 0' failed.`` y `SIGABRT` | `AssertionError` | `assertion failed: n > 0`, y un *panic* |

Comprobado con Python 3.13 y Rust 1.97. En Rust, `assert_eq!(a, b)` escribe además los dos valores cuando no son iguales.
:::

## Conexiones

- El capítulo 17 enseñó el preprocesador. `#e` dentro de una macro la convierte en texto: así `COMPRUEBA` puede escribir la prueba tal cual.
- El capítulo 25 mide la velocidad. Las pruebas dicen si un cambio para ir más rápido ha roto algo.

## La grieta

Ahora el programa hace lo que debe, y las pruebas lo demuestran cada vez. Pero hacer lo que debe no es hacerlo deprisa. Dos programas que dan el mismo resultado pueden tardar uno el doble que el otro, por motivos que no se ven en el código, como el orden en que recorren la memoria. ¿Cómo se mide de verdad cuánto tarda un programa, y por qué? Es el capítulo 25, *Rendimiento: la caché y medir*.

## Ejercicios

1. **Cobertura completa.** Añade al apartado 2 las pruebas `es_bisiesto(1900) == 0` y `es_bisiesto(2000) == 1`. ¿Qué dice gcov ahora? ¿Qué líneas siguen sin ejecutarse?

2. **Contar bien.** Arregla `cuenta_palabras` del apartado 4: cuenta una palabra cada vez que encuentres un carácter que no es espacio justo después de un espacio o al principio. ¿Pasan las cinco pruebas?

3. **Un `assert` con efectos.** ¿Qué escribe este programa compilado normal? ¿Y con `-DNDEBUG`?

   ```c
   int c = 0;
   assert(++c == 1);
   printf("c = %d\n", c);
   ```

4. **Arreglado y vigilado.** Cambia `i <= n` por `i < n` en el apartado 5 y vuelve a pasar las pruebas con `-fsanitize=address,undefined`. ¿Qué dicen?

5. **Un punto medio que no se desborda.** Cambia `punto_medio` del apartado 6 por `return a + (b - a) / 2;`. ¿Cuántas de las mil fallan? ¿Dice algo UBSan?

6. **El código de salida.** Ejecuta `./programa && echo "todo bien"` con el programa del apartado 1 y con el del 2. ¿Qué escribe cada uno?

::::{div}
:class: afondo
7. **Probar las pruebas.** En la `es_bisiesto` del apartado 2, con las cuatro pruebas del ejercicio 1, cambia `a % 400` por `a % 200`. ¿Falla alguna prueba? ¿Qué prueba añadirías para que fallara?

8. ***Fuzzing* con GCC.** Compila cualquier programa con `gcc -fsanitize=fuzzer`. ¿Qué dice GCC? ¿Y qué dice `gcov -b` del programa del apartado 2?
::::

## Solucionario

1. `Lines executed:94.44% of 18` (las dos pruebas nuevas son dos líneas más). Ya se ejecutan las líneas 5 y 7. Solo queda la 16, `fallos++`, y la parte de `"FALLA "` de la 14: no se ejecutan porque ninguna prueba falla, y eso está bien.
2. Sí, las cinco, con `0 fallos`:

   ```c
   int cuenta_palabras(const char *s) {
       int n = 0;
       for (int i = 0; s[i] != '\0'; i++)
           if (s[i] != ' ' && (i == 0 || s[i - 1] == ' '))
               n++;
       return n;
   }
   ```

   Ya no cuenta espacios, sino comienzos de palabra. Con la cadena vacía no entra en el bucle y devuelve 0.
3. Normal, `c = 1`. Con `-DNDEBUG`, `c = 0`: el `assert` desaparece entero, `++c` incluido. Lo que va dentro de un `assert` no debe cambiar nada que el programa necesite.
4. Las dos pruebas pasan, `0 fallos`, y ni ASan ni UBSan dicen nada.
5. Ninguna: `0 de 1000 al azar mal`, y UBSan no dice nada. Con `a` y `b` entre 0 y `RAND_MAX`, `b - a` siempre cabe en un `int`, y `a` más la mitad de la distancia también. Con números negativos, `b - a` podría volver a desbordarse.
6. El del apartado 1 no escribe `todo bien`: termina con el código 1, y `&&` solo ejecuta lo de la derecha si lo de la izquierda termina con 0. El del 2, sí. Así encadenan las pruebas los programas que las ejecutan solas, como GitHub con este libro.

::::{div}
:class: afondo
7. No falla ninguna: 2000 es múltiplo de 200 y de 400, y 1900 no es múltiplo de ninguno de los dos. Las pruebas no distinguen la función buena de la mala. Con `es_bisiesto(2200) == 0`, sí: 2200 es múltiplo de 200 pero no de 400, y la versión cambiada dice que es bisiesto. Cambiar a propósito una función para ver si las pruebas lo notan se llama **prueba de mutaciones**.
8. `unrecognized argument to '-fsanitize=' option: 'fuzzer'`: GCC no lo tiene. Y `gcov -b`, con las dos pruebas del apartado 2, añade `Branches executed:100.00% of 8` y `Taken at least once:50.00% of 8`: se han evaluado todas las condiciones, pero la mitad de las salidas posibles no se han tomado nunca.
::::
