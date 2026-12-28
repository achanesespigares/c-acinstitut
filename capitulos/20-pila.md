---
title: La pila y el montón por dentro
subtitle: Lo que hay entre las variables
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

En el capítulo 19, una variable sin valor, `x`, leyó el 42 que había dejado otra función, `guarda`, que ya había terminado. Su marco había caído justo en el mismo sitio de la pila.

No era la primera pista. El capítulo 5 contó que cada marco de `factorial` ocupaba 32 bytes, «con su dirección de vuelta incluida». El capítulo 7 encontró un canario detrás de las variables de `main`. Y en el capítulo 11, los nodos de 16 bytes salían en el montón cada 32. Todo eso estaba en la memoria, pero el visualizador no lo enseñaba.

## La pregunta

¿Qué hay en un marco además de las variables? ¿Cómo sabe una función adónde tiene que volver? ¿Y qué apunta `malloc` al lado de cada bloque para saber cuánto mide cuando le llega el `free`?

## La idea

En x86-64, la pila crece hacia las direcciones bajas, y cada marco tiene un punto fijo: el registro **`rbp`**. Las variables están por debajo, en `rbp−4`, `rbp−8`… Y en lo alto del marco hay dos palabras de 8 bytes que no son variables:

- en `rbp+8`, la **dirección de vuelta**: la instrucción `call` la deja en la pila al llamar, y es por donde sigue el programa cuando la función termine;
- en `rbp`, el **`rbp` guardado** de quien llamó, para recuperar su marco al volver.

El montón también guarda más de lo que pides. Delante de cada bloque, `malloc` escribe una **cabecera** de 8 bytes con el tamaño del trozo entero, que siempre es múltiplo de 16. Y cuando liberas un bloque, sus primeros bytes pasan a guardar la dirección del siguiente bloque libre.

## Construcción

En este capítulo, los visualizadores llevan algo más. Debajo de las variables, cada marco sale **por dentro**: palabra a palabra, de 8 en 8 bytes, desde la dirección más baja hasta la dirección de vuelta. Cada palabra dice de quién es: de una variable, del canario, del `rbp` guardado, de la dirección de vuelta, o de nadie («sin usar»). Y cada bloque del montón enseña su cabecera.

En el dibujo, el marco más nuevo sale arriba, y las direcciones **crecen hacia abajo**: lo de abajo de un marco es lo más alto de la memoria.

### 1 · Un marco por dentro

:::{tip} Predice
`main` llama a `suma`. Cuando `suma` termine, ¿cómo sabe el procesador que tiene que seguir en la línea 10 de `main`, y no en otra?
:::

```c
#include <stdio.h>

int suma(int a, int b) {
    int s = a + b;
    return s;
}

int main(void) {
    int x = 3;
    int r = suma(x, 4);
    printf("%d\n", r);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/20-pila-1.json","config":{"dentro":true,"etiqueta":"marco por dentro","idea":"Al final de cada marco están el rbp de quien llamó y la dirección de vuelta. Así sabe la función adónde volver.","titulo":"Lo que guarda un marco"}}
```

Mira el marco de `suma` cuando aparece. Tiene cinco palabras, 40 bytes:

- en `rbp−24`, `a` y `b`, las dos en la misma palabra;
- en `rbp−16`, una palabra que no es de nadie;
- en `rbp−8`, `s`;
- en `rbp`, el `rbp` guardado: `0x7fffffffecd0`, el de `main`;
- en `rbp+8`, la dirección de vuelta: `0x555555555189`, que está a mitad de la línea 10 de `main`.

La dirección de vuelta no apunta al principio de la línea 10, sino a la instrucción de después del `call`: la que guarda en `r` lo que devuelve `suma`. Al terminar, `ret` la saca de la pila y el procesador sigue ahí.

El marco de `main` es igual: también tiene su `rbp` guardado y su dirección de vuelta, que apunta a la biblioteca de C. `main` no es la primera función que se ejecuta: la llama el código de arranque de glibc, y cuando `main` termina, vuelve a él.

:::{note} Debajo del final de la pila
`suma` no llama a nadie, y GCC aprovecha para no mover `rsp`, el registro que marca el final de la pila: `a`, `b` y `s` están por debajo de él. Se puede, porque el ABI de x86-64 reserva los 128 bytes de debajo de `rsp`, la **zona roja**: nada que pase fuera del programa, como una señal, los toca. `main`, que sí llama, reserva sus 16 bytes con `sub $0x10,%rsp`.
:::

### 2 · Una función que se llama a sí misma

:::{tip} Predice
`factorial(3)` se llama a sí misma hasta llegar a 1. ¿A qué distancia quedarán sus marcos? ¿Adónde apuntará la dirección de vuelta de cada uno?
:::

```c
#include <stdio.h>

int factorial(int n) {
    if (n <= 1)
        return 1;
    return n * factorial(n - 1);
}

int main(void) {
    int f = factorial(3);
    printf("%d\n", f);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/20-pila-2.json","config":{"dentro":true,"etiqueta":"recursión","idea":"Cada llamada a factorial pone su marco 32 bytes más abajo. El rbp guardado de cada marco apunta al de debajo: forman una cadena hasta main.","titulo":"Una cadena de marcos"}}
```

Con tres marcos de `factorial` en la pila, sus `rbp` son `0x7fffffffecb0`, `0x7fffffffec90` y `0x7fffffffec70`: cada uno 32 bytes más abajo que el anterior. Son los 32 bytes del capítulo 5, ahora a la vista: `n`, una palabra sin usar, el `rbp` guardado y la dirección de vuelta.

Sigue los `rbp` guardados. El de cada marco apunta al marco que tiene debajo, y el último, al de `main`: es una **cadena** que recorre la pila entera, de marco en marco, hasta `main`.

Las direcciones de vuelta también cuentan la historia. La del primer `factorial` lleva a `main`, a la línea 10. Las otras dos llevan a la línea 6 de `factorial`, a mitad de `n * factorial(n - 1)`: cuando la llamada de dentro vuelva, todavía falta multiplicar.

### 3 · El secreto, por dentro

:::{tip} Predice
Es el programa del capítulo 19. ¿Por qué el marco de `lee` cae justo donde estaba el de `guarda`?
:::

```c
#include <stdio.h>

void guarda(void) {
    int secreto = 42;
    printf("guarda %d\n", secreto);
}

void lee(void) {
    int x;
    printf("lee %d\n", x);
}

int main(void) {
    guarda();
    lee();
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/20-pila-3.json","config":{"dentro":true,"etiqueta":"el mismo sitio","idea":"guarda y lee las llama main desde la misma altura de la pila, así que sus marcos ocupan el mismo sitio. Los bytes de secreto siguen ahí.","titulo":"El secreto de guarda, por dentro"}}
```

Las dos funciones las llama `main`, y en el momento de cada llamada la pila acaba en el mismo sitio. Así que el marco de `lee` empieza donde empezaba el de `guarda`: los dos tienen el `rbp` en `0x7fffffffecc0`, y los dos guardan el mismo `rbp` de `main`. Solo cambia la dirección de vuelta: `guarda` vuelve justo después de la llamada de la línea 14, y `lee`, justo después de la de la línea 15.

Cuando `guarda` termina, nadie borra su marco: sus dos últimas instrucciones, `leave` y `ret`, solo cambian registros, como `rsp` y `rbp`, y los bytes se quedan como estaban. `x` está en `rbp−4`, como estaba `secreto`, y lee el 42.

### 4 · El canario y el alineamiento

:::{tip} Predice
`saluda` tiene un array de 8 `char`. ¿Dónde pondrá GCC el canario: antes o después de `copia`?
:::

```c
#include <stdio.h>
#include <string.h>

void saluda(const char *nombre) {
    char copia[8];
    strcpy(copia, nombre);
    printf("Hola, %s\n", copia);
}

int main(void) {
    saluda("Ana");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/20-pila-4.json","config":{"dentro":true,"etiqueta":"canario","idea":"El canario está entre el array y el rbp guardado: para llegar a la dirección de vuelta desde copia, hay que pisarlo antes.","titulo":"Un canario antes de la vuelta"}}
```

El canario está en `rbp−8`, justo después de `copia` y justo antes del `rbp` guardado y de la dirección de vuelta. Un `strcpy` que se pase de `copia` escribe hacia las direcciones altas, y pisa primero el canario. Al salir, `saluda` compara el canario con el original, y si no es el mismo, se aborta antes del `ret`: antes de saltar a una dirección de vuelta que ya no sería la suya.

Su primer byte es siempre `00`, porque glibc lo pone a cero. Los otros 7 son al azar, distintos en cada ejecución, y por eso el visualizador no los enseña. Con ese cero delante, un `printf` o un `strcpy` que lean `copia` sin su cero final se paran en él antes de llegar a los bytes al azar.

Solo `saluda` tiene canario: `main` no tiene arrays, y el GCC de Ubuntu (`-fstack-protector-strong`) solo protege las funciones con arrays o con variables cuya dirección se usa.

Falta una palabra sin usar, en `rbp−32`. El marco de `saluda` reserva 32 bytes, aunque `nombre`, `copia` y el canario solo necesitan 24, porque el ABI de x86-64 pide que, justo antes de cada `call`, `rsp` sea múltiplo de 16. Por eso las funciones que llaman a otras reservan siempre un múltiplo de 16.

### 5 · La cabecera de cada bloque

:::{tip} Predice
Se piden 12, 24, 25 y 100 bytes. ¿A qué distancia quedarán los bloques en el montón?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    char *a = malloc(12);
    char *b = malloc(24);
    char *c = malloc(25);
    char *d = malloc(100);
    printf("%td %td %td\n", b - a, c - b, d - c);
    free(a);
    free(b);
    free(c);
    free(d);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/20-pila-5.json","config":{"dentro":true,"etiqueta":"cabeceras","idea":"Cada bloque lleva delante 8 bytes con el tamaño del trozo entero: lo pedido más 8, redondeado a múltiplo de 16, y nunca menos de 32.","titulo":"Lo que apunta malloc"}}
```

Escribe `32 32 48`. Cada bloque tiene delante, en los 8 bytes de antes de su dirección, una cabecera: `0x21` para los dos primeros, `0x31` para el tercero y `0x71` para el cuarto. El número es el tamaño del **trozo** entero, cabecera incluida, y la regla es sencilla:

- se suma 8 a lo pedido, por la cabecera;
- se redondea hacia arriba a un múltiplo de 16;
- nunca se baja de 32.

Con 12 y con 24 sale 32: los dos caben en el mismo tamaño, y un bloque de 12 tiene en realidad 24 bytes útiles. Con 25 ya no cabe en 32, y sale 48. Con 100, 112 (`0x70`).

Si el tamaño es múltiplo de 16, sus 4 bits de abajo son siempre 0, y glibc aprovecha 3 de ellos como banderas. El 1 de `0x21` es la bandera **P**: el trozo de antes está en uso. Para leer el tamaño, glibc borra las banderas con una máscara, `& ~7`, como en el capítulo 18.

¿Por qué el primer bloque está en `0x5555555592a0`, y no al principio del montón? Porque el principio lo ocupa la propia contabilidad de glibc: una tabla de 656 bytes (`0x290`) que se reserva con el primer `malloc` (ejercicio 3).

::::{div}
:class: afondo
### 6 · Lo que deja `free`

:::{tip} Predice
Se liberan `a` y después `b`, los dos de 16 bytes. Luego se piden dos bloques más del mismo tamaño. ¿Cuál recibe cada uno?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *a = malloc(16);
    int *b = malloc(16);
    free(a);
    free(b);
    int *c = malloc(16);
    int *d = malloc(16);
    printf("%d %d\n", c == b, d == a);
    free(c);
    free(d);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/20-pila-6.json","config":{"dentro":true,"etiqueta":"tcache","idea":"free no devuelve el bloque al sistema: lo pone el primero de una lista de libres. El siguiente malloc del mismo tamaño saca el último que entró.","titulo":"Una lista de bloques libres"}}
```

Escribe `1 1`: `c` recibe el bloque de `b`, y `d` el de `a`. Al revés de como se liberaron.

`free` no devuelve el trozo al sistema. glibc lo guarda en la **tcache**, una lista de trozos libres para cada tamaño (64 listas, con 7 trozos como mucho cada una). La lista se usa como una pila (capítulo 12): el último que entra es el primero que sale. Por eso `c` recibe el último liberado.

La lista se guarda dentro de los propios bloques libres. Al liberar `b`, sus primeros 8 bytes pasan a guardar la dirección del siguiente libre, `a`. Los de `a` guardan 0 (cifrado, como verás enseguida): es el último. Y `malloc` no los borra al devolver el bloque: cuando `c` recibe el de `b`, sus primeros bytes siguen siendo `f9 c7 00 00 50 55 00 00`, que se leen como 51193 y 21840. El visualizador enseña esa dirección, pero en la memoria no está tal cual, sino cifrada: desde la versión 2.32, glibc guarda la dirección mezclada (con un o exclusivo, `^`) con la dirección del propio bloque desplazada 12 bits, para que un programa que se pase de un bloque no pueda poner ahí una dirección a su gusto (ejercicio 8). Los bytes `f9 c7 00 00 50 55 00 00` de `c` son eso: `0x55500000c7f9` es `0x5555555592a0`, la dirección de `a`, cifrada con la de `b`. Mientras el bloque está libre, los 8 bytes siguientes llevan una marca al azar con la que glibc detecta el doble `free` del capítulo 10.

### 7 · Los bloques grandes

No todos los bloques salen del montón. Desde 128 KiB (131 072 bytes), si no tiene un trozo libre que sirva, `malloc` pide la memoria directamente al sistema, con la llamada `mmap`, y la devuelve entera con `munmap` al liberarla. Con 200 000 bytes, la cabecera es `0x31002`: un trozo de 200 704 bytes, 49 páginas de 4096, con la bandera **M** (2), de `mmap`. Con 100 000, la cabecera es `0x186b1`, y el bloque sale del montón como los demás (ejercicio 6). Los 128 KiB son el punto de partida: glibc puede subirlo sobre la marcha.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Quién recuerda adónde volver | La dirección de vuelta, en la pila | Python lleva sus propios marcos, y `f_back` apunta al de quien llamó | Como en C: la dirección de vuelta, en la pila |
| Demasiadas llamadas | `SIGSEGV`, al acabarse la pila | `RecursionError: maximum recursion depth exceeded`, a las 1000 | Se aborta: `has overflowed its stack` |
| Pedir memoria | `malloc`, con su cabecera | Los objetos de hasta 512 bytes, con su propio gestor (*pymalloc*); los mayores, con `malloc` | `Box` y `Vec`, con el gestor global: aquí, el `malloc` de glibc |

Comprobado con GCC 15.2, glibc 2.39, Python 3.13 y Rust 1.97. En Python, `sys._getframe().f_back.f_code.co_name` dentro de `suma` da `main`, y `sys.getrecursionlimit()` da 1000. En Rust, la documentación dice que el gestor de memoria por defecto no está especificado; pero un `Box` de 24 bytes lleva delante `0x21` y uno de 100, `0x71`: es el `malloc` de glibc.
:::

## Conexiones

- El proyecto del capítulo 27 es escribir tu propio `malloc`: con una cabecera delante de cada bloque, tamaños redondeados a 16 con una máscara y una lista de libres guardada dentro de los propios bloques, como la tcache.
- El capítulo 22 usa `gdb`, la misma herramienta que lee estos marcos para el visualizador: su orden `backtrace` enseña la pila de marcos, de la llamada más reciente a `main`.

## La grieta

Todo lo de este capítulo se ha visto con `-O0`, donde GCC traduce cada línea tal cual: cada variable tiene su sitio en el marco, cada función guarda su `rbp`. Con `-O2`, muchas variables no llegan a la memoria, y la llamada a `suma` puede desaparecer. ¿Qué hace exactamente el optimizador con un programa? Es el capítulo 21, *Lo que hace el optimizador*.

## Ejercicios

1. **¿Cuánto baja la pila?** La función `baja(int n, uintptr_t antes)` tiene una variable, `uintptr_t aqui = (uintptr_t) __builtin_frame_address(0)`, que es su `rbp`, y se llama a sí misma con `baja(n - 1, aqui)`. Si escribe `antes - aqui` cada vez, ¿qué número sale?

2. **Tamaños de trozo.** Con la regla del apartado 5, ¿qué cabecera llevan los bloques de 1, 24, 25, 40, 100 y 1000 bytes? ¿Cuántos bytes útiles tiene cada uno? Compruébalo con `malloc_usable_size`, de `<malloc.h>`, y con `size_t cabecera(void *p) { return ((size_t *) p)[-1]; }`.

3. **El principio del montón.** `sbrk(0)`, de `<unistd.h>`, da la dirección donde acaba la memoria del programa, que antes del primer `malloc` es donde empezará el montón. Guárdala en `inicio`, pide un bloque de 1 byte y escribe `p - inicio`. ¿Cuánto da? ¿Qué cabecera hay en `inicio + 8`?

4. **Tres en la tcache.** Pide tres bloques de 16 bytes, `a`, `b` y `c`, libéralos en ese orden y pide otros tres, `x`, `y` y `z`. ¿Qué bloque viejo recibe cada uno?

5. **Sin canario.** El programa del apartado 4 con `saluda(argv[1])`: ejecútalo con 40 letras `A`. ¿Qué pasa? Compílalo con `-fno-stack-protector` y repítelo. ¿Qué cambia, y por qué?

6. **Grande o pequeño.** Pide 100 000 bytes y 200 000 bytes y escribe sus cabeceras. ¿De dónde sale cada uno? Compruébalo con `strace -e trace=mmap,munmap`.

::::{div}
:class: afondo
7. **Pisar una cabecera.** `a` y `b` son bloques de 16 bytes, seguidos, y `a` es un `int *`. Un bucle pone a 0 `a[0]` hasta `a[7]`. Después se libera `b`. ¿Qué pasa?

8. **Descifrar la tcache.** Libera `a` y después `b`, de 16 bytes, y copia con `memcpy` los primeros 8 bytes de `b` en un `uintptr_t crudo`. ¿Es `crudo` la dirección de `a`? ¿Y `crudo ^ ((uintptr_t) b >> 12)`? (Leer un bloque liberado es el error del capítulo 10: aquí solo se hace para mirar, y las direcciones se guardan antes de los `free`.)
::::

## Solucionario

1. 48 cada vez. El marco de `baja` tiene `n`, `antes` y `aqui`, que con el relleno ocupan los 32 bytes que reserva con `sub $0x20,%rsp`, más el `rbp` guardado y la dirección de vuelta: 48, múltiplo de 16.
2. 1 y 24: cabecera `0x21`, trozo de 32, 24 útiles. 25 y 40: `0x31`, trozo de 48, 40 útiles. 100: `0x71`, 112, 104 útiles. 1000: `0x3f1`, 1008, 1000 útiles. Los útiles son siempre el trozo menos 8: lo que ocupa la cabecera.
3. 672. En `inicio + 8` está la cabecera `0x291`: un trozo de 656 bytes (`0x290`), con la bandera P. Es la tabla de la tcache: 64 contadores de 2 bytes y 64 direcciones de 8, 640 bytes, que con la regla del apartado 5 dan un trozo de 656. El trozo del bloque de 1 byte empieza justo detrás, en 656, y su dirección está 16 bytes más allá, en 672: cada trozo empieza 16 bytes antes de su dirección, con 8 bytes que en realidad usa el trozo de delante (por eso un trozo de 32 da 24 útiles) y los 8 de la cabecera. Fuera del visualizador, las direcciones cambian en cada ejecución, pero la resta no.
4. `x` recibe el de `c`, `y` el de `b` y `z` el de `a`: escribe `c b a`. La tcache saca primero el último que entró.
5. Con el canario: `*** stack smashing detected ***` y `SIGABRT` (código 134). Sin canario: `SIGSEGV` (código 139). Las 40 `A` pasan por encima del `rbp` guardado y de la dirección de vuelta. Sin canario que lo detecte, `ret` intenta saltar a `0x4141414141414141` (`41` es la `A`), que ni siquiera es una dirección válida, y el procesador se para ahí mismo. Con canario, el programa se para antes del `ret`.
6. 100 000: `0x186b1`, un trozo de 100 016 bytes del montón (P). 200 000: `0x31002`, un trozo de 200 704 con la bandera M. `strace` enseña `mmap(NULL, 200704, …)` al pedirlo y `munmap(…, 200704)` al liberarlo.

::::{div}
:class: afondo
7. `a` tiene 24 bytes útiles: `a[0]` hasta `a[5]`. `a[6]` y `a[7]` son los 8 bytes de después, la cabecera de `b`, que queda a 0. Al liberar `b`, glibc lee un trozo de tamaño 0, ve que no puede ser, escribe `free(): invalid pointer` y para el programa con `SIGABRT`. Ni GCC ni el programa avisan al escribir: el error salta más tarde, lejos de donde se cometió.
8. `crudo` no es `a`: escribe `0 1`. Descifrado con `^ ((uintptr_t) b >> 12)`, sí. Es el cifrado de glibc (*Safe-Linking*): depende de dónde está cada bloque, y fuera de un depurador eso cambia en cada ejecución. Para escribir en un bloque libre una dirección que `malloc` acabe devolviendo, hay que saber dónde está el bloque.
::::
