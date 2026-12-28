---
title: Del código al ejecutable
subtitle: Lo que pasa entre gcc y ./programa
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

En el capítulo 1, `gcc programa.c -o programa` resultó ser cuatro etapas seguidas: preprocesar, compilar, ensamblar y enlazar. Desde entonces, cada programa del libro ha sido un solo archivo, y cada variable ha vivido en la pila, dentro de una función, o en el montón, pedida con `malloc`.

Los programas de verdad no son así. Se reparten en muchos archivos, usan variables que no son de ninguna función y llevan líneas que no son C, como `#define`. Todo eso lo resuelven las etapas que hay entre lo que escribes y el ejecutable.

## La pregunta

¿Qué hace cada etapa con tu programa? ¿Dónde acaban, dentro del ejecutable, las funciones, los textos y las variables? ¿Y cómo se juntan varios archivos en un solo programa?

## La idea

El **preprocesador** trabaja con texto, antes de que el compilador vea una sola línea de C. `#include` pega un archivo entero en su sitio, y `#define` cambia una palabra por otra. No sabe nada de tipos ni de operadores.

Después, el compilador y el ensamblador traducen cada archivo `.c` por separado a un **archivo objeto** (`.o`). Además del código máquina, el objeto lleva una **tabla de símbolos**: la lista de lo que define (sus funciones y sus variables globales) y de lo que necesita de fuera.

El **enlazador** junta los objetos y las bibliotecas, busca cada símbolo que falta, y coloca cada cosa en una **sección** del ejecutable:

- `.text`, el código de las funciones;
- `.rodata`, los datos que no se pueden cambiar, como los textos entre comillas;
- `.data`, las variables globales con un valor inicial;
- `.bss`, las variables globales que empiezan a cero.

Al ejecutar el programa, el sistema carga esas secciones en la memoria. Las variables que viven en ellas existen antes de que empiece `main` y hasta que el programa termina.

## Construcción

Desde este capítulo, el visualizador enseña también, encima de la pila, las variables que no viven en ella: las **globales** y las **`static`**, cada una con la sección del ejecutable en la que está.

### 1 · Una macro no es una función

:::{tip} Predice
`CUADRADO(1 + 2)` debería ser 3 al cuadrado. ¿Qué escribe el programa?
:::

```c
#include <stdio.h>

#define CUADRADO(x) x * x
#define CUADRADO_BIEN(x) ((x) * (x))

int main(void) {
    int a = CUADRADO(1 + 2);
    int b = CUADRADO_BIEN(1 + 2);
    printf("%d %d\n", a, b);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/17-ejecutable-1.json","config":{"etiqueta":"#define","idea":"El preprocesador cambia el texto de la macro antes de que llegue al compilador. No calcula nada: copia.","titulo":"Cinco en lugar de nueve"}}
```

`a` vale 5. El preprocesador ha cambiado `CUADRADO(1 + 2)` por `x * x` con `1 + 2` en el sitio de cada `x`, letra a letra. Con `gcc -E`, que se para después de preprocesar, se ve lo que recibe de verdad el compilador:

```text
int a = 1 + 2 * 1 + 2;
int b = ((1 + 2) * (1 + 2));
```

La multiplicación va antes que la suma, así que la primera línea es 1 + 2 + 2 = 5. En `CUADRADO_BIEN`, los paréntesis alrededor de cada `x` y de la macro entera mantienen juntos los trozos, y da 9. Es lo que recomienda el manual del preprocesador de GCC: paréntesis en cada argumento y alrededor de toda la definición.

El visualizador no llega a ver `CUADRADO`. Cuando gdb se para en la línea 7, el programa que ejecuta ya es el de `gcc -E`: la macro desapareció antes de compilar.

### 2 · Variables fuera de la pila

:::{tip} Predice
`visita` no recibe nada y no devuelve nada. ¿Qué escribe el programa?
:::

```c
#include <stdio.h>

int visitas = 0;
int record = 3;

void visita(void) {
    visitas = visitas + 1;
    if (visitas > record)
        record = visitas;
}

int main(void) {
    visita();
    visita();
    visita();
    visita();
    printf("%d visitas, récord %d\n", visitas, record);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/17-ejecutable-2.json","config":{"etiqueta":"global","idea":"Una variable global no está en ningún marco: vive en una sección del ejecutable durante todo el programa, y cualquier función la puede leer y cambiar.","titulo":"Cuatro visitas"}}
```

`visitas` y `record` se declaran fuera de cualquier función: son **variables globales**. En el primer paso ya están en la memoria, con su valor, antes de que `main` haga nada. Cada llamada a `visita` cambia `visitas` sin recibirla, y el programa escribe `4 visitas, récord 4`.

Mira sus secciones. `record`, que empieza en 3, está en `.data`. `visitas` está en `.bss`, aunque se escriba `= 0`: GCC guarda en `.bss` todo lo que empieza a cero. El manual de GCC lo dice así: por defecto, las variables que empiezan a cero van a `.bss`. Una global sin valor inicial también empieza a 0, porque así lo pide C: lo que dura todo el programa empieza a cero si no se le da otro valor, y se prepara una sola vez, antes de `main`.

Una global es cómoda, porque no hace falta pasarla de función en función, pero cualquier función puede cambiarla. En un programa grande, saber quién cambió una global y cuándo es mucho más difícil que seguir un argumento.

### 3 · Una variable que recuerda

:::{tip} Predice
`siguiente` pone `turno` y `veces` a 0 y les suma 1. ¿Qué escriben las tres llamadas?
:::

```c
#include <stdio.h>

int siguiente(void) {
    static int turno = 0;
    int veces = 0;
    turno = turno + 1;
    veces = veces + 1;
    printf("turno %d, veces %d\n", turno, veces);
    return turno;
}

int main(void) {
    siguiente();
    siguiente();
    siguiente();
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/17-ejecutable-3.json","config":{"etiqueta":"static","idea":"Una variable static dentro de una función vive fuera de la pila: conserva su valor de una llamada a la siguiente, y solo la ve esa función.","titulo":"Turno 1, 2, 3"}}
```

Escribe `turno 1`, `turno 2` y `turno 3`, y las tres veces `veces 1`. `veces` es una variable normal: cada llamada crea un marco nuevo, y en él una `veces` nueva que empieza en 0. `turno` lleva `static`, y no está en ningún marco: el visualizador la enseña fuera de la pila, en `.bss`, como «static de siguiente».

El `= 0` de una `static` no se ejecuta en cada llamada. El valor inicial lo pone el programa una sola vez, antes de que empiece `main`, como en una global. Por eso gdb ni siquiera se para en la línea 4. `turno` dura todo el programa, como una global, pero solo se puede usar dentro de `siguiente`.

### 4 · Dónde vive cada cosa

:::{tip} Predice
Ordena de la dirección más baja a la más alta: el código de `doble`, el texto `"hola"`, `total`, `cero`, el bloque de `malloc` y `local`.
:::

```c
#include <stdio.h>
#include <stdlib.h>

const int limite = 10;
int total = 7;
int cero;

int doble(int x) {
    return 2 * x;
}

int main(void) {
    int local = 1;
    const char *texto = "hola";
    int (*f)(int) = doble;
    int *bloque = malloc(sizeof(int));
    if (bloque == NULL)
        return 1;
    *bloque = f(total + local);
    printf("%d %s %d %d\n", *bloque, texto, limite, cero);
    free(bloque);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/17-ejecutable-4.json","config":{"etiqueta":"secciones","idea":"El código, los textos, las globales, el montón y la pila están en zonas distintas de la memoria, siempre en el mismo orden.","titulo":"Un mapa de la memoria"}}
```

Estas son las direcciones del visualizador, de menor a mayor:

| Qué | Dirección | Dónde |
|---|---|---|
| El código de `doble` | `0x555555555189` | `.text` |
| `limite` y el texto `"hola"` | `0x555555556004` y `0x555555556008` | `.rodata` |
| `total` | `0x555555558010` | `.data` |
| `cero` | `0x555555558018` | `.bss` |
| El bloque de `malloc` | `0x5555555592a0` | el montón |
| `local` | `0x7fffffffecb4` | la pila |

Primero va el código, después lo que no se puede cambiar, y después las globales: las secciones, en el orden en que el enlazador las coloca en el ejecutable. El montón viene detrás, y la pila está muy lejos, cerca del final de las direcciones que puede usar un programa. `limite` es `const`, y por eso está en `.rodata`, junto a los textos.

La tabla de símbolos del ejecutable dice lo mismo. `nm` la enseña: la dirección de cada símbolo dentro del ejecutable y una letra con su sección.

```text
0000000000004018 B cero
0000000000001189 T doble
0000000000002004 R limite
000000000000119b T main
0000000000004010 D total
```

`T` es `.text`, `R` es `.rodata`, `D` es `.data` y `B` es `.bss`. Las direcciones de `nm` son las del visualizador menos `0x555555554000`, el sitio donde se carga el programa. Dentro de gdb, ese sitio es siempre el mismo. Fuera, cambia en cada ejecución, para que un atacante no sepa dónde está cada cosa, pero las distancias dentro del ejecutable no cambian.

### 5 · El enlazador no lo encuentra

:::{tip} Predice
El programa usa `doble`, que se declara en la línea 3 y no se define en ninguna parte. ¿En qué etapa falla?
:::

```c
#include <stdio.h>

int doble(int x);

int main(void) {
    int a = doble(21);
    printf("%d\n", a);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/17-ejecutable-5.json","config":{"etiqueta":"enlazador","idea":"Una declaración le basta al compilador. El enlazador necesita la definición, en este archivo o en otro.","titulo":"undefined reference"}}
```

El compilador traduce `main` sin quejarse. La línea 3 es una **declaración**: promete que existe una función `doble` que recibe un `int` y devuelve un `int`, y con eso al compilador le basta para preparar la llamada. Donde iría la dirección de `doble`, deja un hueco con su nombre. Al final, el enlazador busca la **definición**, el cuerpo de la función, para llenar el hueco. No la encuentra ni en el programa ni en la biblioteca de C, y para: `undefined reference to 'doble'`.

Normalmente la definición está en otro archivo. Así se reparte un programa en tres:

- `doble.h` tiene la declaración, `int doble(int x);`;
- `doble.c` empieza con `#include "doble.h"` y tiene la definición, `int doble(int x) { return 2 * x; }`;
- `main.c` incluye `doble.h` y llama a `doble`.

```c
#include <stdio.h>
#include "doble.h"

int main(void) {
    int a = doble(21);
    printf("%d\n", a);
    return 0;
}
```

Con comillas, `#include` busca primero en la carpeta del archivo; con `<>`, en las carpetas del sistema. `gcc -c main.c` y `gcc -c doble.c` compilan cada archivo por separado, sin enlazar, y `nm` enseña la tabla de símbolos de cada objeto:

```text
$ nm main.o
                 U doble
0000000000000000 T main
                 U printf
$ nm doble.o
0000000000000000 T doble
```

`U` significa «sin definir aquí»: `main.o` necesita `doble` y `printf`. `gcc main.o doble.o -o programa` los enlaza: el enlazador encuentra `doble` en `doble.o` y `printf` en la biblioteca de C, y el programa escribe `42`. `gcc main.c doble.c -o programa` hace todo de una vez.

Cada función se define en un solo archivo y se declara, a través del `.h`, en todos los que la usan. Con las variables globales pasa lo mismo: en el `.h` va `extern int total;`, que solo declara, y en un `.c` va `int total = 0;`, que la define. Y lo que lleva `static` fuera de las funciones no sale del archivo: otro archivo no lo puede usar, aunque lo declare.

::::{div}
:class: afondo
### 6 · Lo que no se puede escribir

:::{tip} Predice
`p` apunta primero a `maximo` y después a `limite`. Las dos valen 10. ¿Qué pasa en la línea 11?
:::

```c
#include <stdio.h>

const int limite = 10;
int maximo = 10;

int main(void) {
    int *p = &maximo;
    *p = 20;
    printf("maximo = %d\n", maximo);
    p = (int *) &limite;
    *p = 20;
    printf("limite = %d\n", limite);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/17-ejecutable-6.json","config":{"etiqueta":".rodata","idea":"Una global const está en .rodata, y el sistema carga .rodata en memoria de solo lectura. Quitarle el const con un cast engaña al compilador, no a la memoria.","titulo":"SIGSEGV en la línea 11"}}
```

`*p = 20` cambia `maximo` sin problema: está en `.data`, que se puede escribir. Escribe `maximo = 20`. El `(int *)` de la línea 10 le dice al compilador que `&limite` es un `int *` normal, sin `const`, y GCC lo acepta sin avisar. Pero `limite` está en `.rodata`, y el sistema carga esa sección en memoria de solo lectura. La línea 11 intenta escribir allí y el programa recibe `SIGSEGV`.

Para el estándar de C, escribir en algo declarado `const` es **comportamiento indefinido**: puede pasar cualquier cosa, y aquí el sistema para el programa. El capítulo 19 se dedica entero a ese tipo de errores.

### 7 · Debajo de la biblioteca: las llamadas al sistema

`printf` y `fopen` no escriben en la pantalla ni abren archivos por sí mismas. Se lo piden al sistema operativo con **llamadas al sistema**: `openat` para abrir un archivo, `write` para escribir bytes, `close` para cerrarlo. `strace` ejecuta un programa y apunta cada llamada al sistema que hace, con sus argumentos y lo que devuelve.

Este es el primer programa del capítulo 16, el que guarda dos notas en `notas.txt` y escribe `Guardado`, con su salida mandada a un archivo. Estas son sus llamadas a `openat`, `write` y `close` desde que abre `notas.txt`:

```text
openat(AT_FDCWD, "notas.txt", O_WRONLY|O_CREAT|O_TRUNC, 0666) = 3
write(3, "Ana 8.5\nBiel 7\n", 15)       = 15
close(3)                                = 0
write(1, "Guardado\n", 9)               = 9
```

`fopen(…, "w")` se convierte en `openat` con «solo escribir, crear si no existe, vaciar si existe», y el sistema devuelve un número: el **descriptor** 3, el que el visualizador enseñaba en el `FILE` del capítulo 16. Los dos `fprintf` son un solo `write` de 15 bytes, cuando `fclose` vacía el búfer. Y `printf` es un `write` en el descriptor 1, que es `stdout`. El 0 es `stdin` y el 2, `stderr`: los tres están abiertos desde que empieza el programa.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Macros | `#define` cambia texto: `CUADRADO(1 + 2)` da 5 | No tiene | `macro_rules!` pone la expresión entera: `cuadrado!(1 + 2)` da 9 |
| Cambiar una global desde una función | Directamente | Con `global`; sin él, la asignación crea una variable local | Con `static mut`, y solo dentro de `unsafe` |
| Lo que se traduce de una vez | Cada archivo `.c`, por separado, en un `.o` | Cada módulo, a bytecode, cuando se importa | El crate entero: todos sus archivos juntos |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. En Python, `visitas = visitas + 1` dentro de una función sin `global` da `UnboundLocalError: cannot access local variable 'visitas' where it is not associated with a value`: la asignación convierte `visitas` en local, y la local no tiene valor todavía. En Rust, cambiar un `static mut` fuera de `unsafe` es el error `E0133`. Rust lo exige porque una variable que todo el programa puede cambiar a la vez es una fuente de errores difíciles de encontrar.
:::

## Conexiones

- En el [capítulo 17 del libro de SQL](https://sql.antonychanes.com/capitulos/orden), una consulta se escribe en un orden y se ejecuta en otro, y un nombre del `SELECT` todavía no existe en el `WHERE`. Aquí pasa algo parecido: lo que escribes no es lo que recibe el compilador, y una macro ya no existe cuando se compila.
- En el proyecto del capítulo 27 escribirás tu propio `malloc` en un archivo aparte, y el enlazador lo juntará con el programa que lo usa, como `doble.c` en el apartado 5.

## La grieta

En el apartado 4, el visualizador enseña cada variable como bytes, y `limite`, que vale 10, es `0a 00 00 00`: el byte de menos peso va primero. `nm` escribe las direcciones en hexadecimal, con 16 cifras. ¿Cómo se guarda de verdad un número en la memoria, qué pasa con los negativos, y cómo se cambia un solo bit? Es el capítulo 18, *Bits y bytes*.

## Ejercicios

1. **Una macro de máximo.** Con `#define MAX(a, b) a > b ? a : b`, ¿cuánto vale `10 * MAX(2, 3)`? Mira qué recibe el compilador con `gcc -E` y arregla la macro.

2. **Dos `n`.** Hay una global `int n = 5;`. La función `cambia` hace `int n = 1; n = n + 1;`. Después de llamarla, ¿cuánto vale la global? ¿Y si en `cambia` quitas el `int` de `int n = 1`?

3. **Las letras de `nm`.** Predice la letra que da `nm` a cada símbolo de este archivo, y compruébalo con `gcc -c letras.c` y `nm letras.o`:

   ```c
   int a = 1;
   int b;
   const int c = 2;
   static int d = 3;
   int otra(void);

   int f(void) {
       return a + b + c + d + otra();
   }
   ```

4. **Dos archivos.** Reparte en `suma.h`, `suma.c` y `main.c` una función `suma(a, b)` y un `main` que escriba `suma(2, 3)`. ¿Qué pasa si compilas solo `main.c`? ¿Y si `main.c` no incluye `suma.h`?

5. **Una global en el `.h`.** `cuenta.h` tiene `int total;`, y lo incluyen `main.c` y `cuenta.c`, que tiene una función `suma_uno` que suma 1 a `total`. ¿Qué dice `gcc main.c cuenta.c`? Arréglalo.

6. **Un millón de ceros.** Compila un programa con la global `int grande[1000000];` y otro con `int grande[1000000] = {1};`. ¿Cuánto mide cada ejecutable? ¿Por qué?

::::{div}
:class: afondo
7. **Incluido dos veces.** `punto.h` define `struct punto` y la constante `static const struct punto ORIGEN = {0, 0};`. `linea.h` incluye `punto.h`, y `main.c` incluye los dos. ¿Compila? Arréglalo con una guarda de inclusión: `#ifndef PUNTO_H`, `#define PUNTO_H` y `#endif`.

8. **Contar las llamadas.** Un programa escribe tres líneas con tres `printf`. Con `strace -e trace=write ./programa > salida.txt`, ¿cuántos `write` hace al descriptor 1? ¿Y si pones `fflush(stdout)` después de los dos primeros?
::::

## Solucionario

1. Vale 2, no 30. `gcc -E` enseña `int r = 10 * 2 > 3 ? 2 : 3;`: el `10 *` se pega al primer 2, y `20 > 3` es cierto, así que el resultado es el `2` de después del `?`. Con `#define MAX(a, b) ((a) > (b) ? (a) : (b))` da 30.
2. Sigue valiendo 5: `int n = 1` crea una `n` local que tapa la global, y `cambia` solo toca la suya. Sin el `int`, `n = 1` es la global, que acaba valiendo 2. Con `-Wall -Wextra`, GCC no avisa de que una local tape a una global; con `-Wshadow`, sí: `declaration of 'n' shadows a global declaration`.
3. `a` es `D` (`.data`), `b` es `B` (`.bss`), `c` es `R` (`.rodata`), `f` es `T` (`.text`) y `otra` es `U`: se usa y no se define en este archivo. `d` sale con `d` minúscula: está en `.data`, pero la minúscula dice que es local, por el `static`, y otro archivo no la puede usar.
4. Con los tres archivos, `gcc main.c suma.c -o programa` escribe `5`. Sin `suma.c`, compila, pero el enlazador dice `undefined reference to 'suma'`. Sin el `#include "suma.h"` no llega ni a enlazar: GCC 15 da el error `implicit declaration of function 'suma'`. Llamar a una función sin declararla no está permitido desde C99, pero GCC lo dejaba pasar con un aviso; desde GCC 14 es un error.
5. El enlazador dice `multiple definition of 'total'`: cada `.c` que incluye `cuenta.h` define su propia `total`, y hay dos. Antes de GCC 10, el enlazador juntaba en una sola variable las globales sin valor inicial que se llamaban igual, sin decir nada (todavía lo hace con `-fcommon`); desde GCC 10 es un error. El arreglo es poner `extern int total;` en `cuenta.h` y `int total = 0;` solo en `cuenta.c`. El programa escribe `2`.
6. El de `int grande[1000000];` mide 15 808 bytes, y el de `= {1}`, 4 015 824: 4 MB más. El primer array empieza a cero y va a `.bss`, que en el archivo solo apunta su tamaño (`size` dice `bss 4000032`). El segundo tiene un valor inicial, aunque sea un solo 1, y va a `.data`, que guarda en el archivo cada byte: los 4 000 000 del array.

::::{div}
:class: afondo
7. No compila: `error: redefinition of 'ORIGEN'`. `punto.h` entra dos veces en `main.c`, una directamente y otra a través de `linea.h`. Con la guarda, la segunda vez `PUNTO_H` ya está definido y el preprocesador se salta todo hasta el `#endif`: compila, y el programa devuelve 3. Fíjate en que `struct punto`, repetido, no daba error: desde C23 se puede definir dos veces el mismo `struct` si las dos definiciones son iguales. Una variable con valor inicial, no.
8. Un solo `write`, `write(1, "uno\ndos\ntres\n", 13)`: con la salida en un archivo, `stdout` tiene un búfer completo y lo manda todo al final (capítulo 16). Con los dos `fflush`, tres. En una terminal también serían tres, uno por línea.
::::
