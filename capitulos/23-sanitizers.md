---
title: Sanitizers y Valgrind
subtitle: Que el programa avise en cuanto toca lo que no es suyo
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

AddressSanitizer ya ha salido varias veces: en el capítulo 7 encontró un array desbordado, en el 10 un bloque usado después de liberarlo y dos fugas, y en el 19 su compañero, UBSan, cazó un `int` desbordado. Siempre de pasada, como un ejercicio más.

En el capítulo 22, gdb encontró quién había borrado `total`, pero solo porque ya sabíamos qué variable vigilar. Muchos errores de memoria no rompen nada: el programa escribe un resultado razonable y sigue. Para esos hace falta otra cosa.

## La pregunta

¿Cómo se encuentra un error de memoria que no da ninguna señal? ¿Qué herramientas hay, qué ve cada una y qué se les escapa? ¿Y cuánto cuestan?

## La idea

Hay dos maneras de vigilar todos los accesos a la memoria de un programa:

- **Los sanitizers** cambian el programa al compilarlo. Con `-fsanitize=address`, GCC añade una comprobación antes de cada lectura y cada escritura: es **AddressSanitizer** (ASan), que también busca fugas con **LeakSanitizer**. Con `-fsanitize=undefined`, comprueba las operaciones con comportamiento indefinido (capítulo 19): es **UndefinedBehaviorSanitizer** (UBSan). Hay que volver a compilar, y el programa va más lento: con ASan, unas dos veces (apartado 7).
- **Valgrind** no toca el programa. Lo ejecuta en un procesador simulado y mira cada instrucción mientras pasa. Sirve con el ejecutable de siempre (compilado con `-g`, para que diga las líneas), pero el programa va muchas veces más lento.

Ninguna herramienta lo ve todo, y lo que se le escapa a una lo ve la otra.

## Construcción

Los visualizadores de este capítulo enseñan el mismo programa ejecutado de varias maneras: sin nada, con ASan, con UBSan o con Valgrind. Elige una con los botones. La terminal enseña lo que escriben el programa y la herramienta, con los colores que usan en una terminal de verdad. En el programa se marcan las líneas que cita el informe: en vino, la del error; en azul, donde se reservó el bloque; en gris, donde se liberó; en ocre, de dónde sale un valor o dónde está definida una variable.

Todo lo han escrito GCC 15, ASan, UBSan y Valgrind 3.22 con estos programas. Las direcciones cambian en cada ejecución, porque el sistema coloca la memoria al azar; para que salgan siempre iguales, los programas se han ejecutado con esa colocación al azar apagada (`setarch -R`), como hace gdb. El número entre `==` al principio de las líneas es el del proceso, y ese cambia siempre.

### 1 · Un bloque que se queda corto

:::{tip} Predice
El bucle escribe `v[3]` en un bloque de 3 `int`. Sin ninguna herramienta, ¿se nota algo?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *v = malloc(3 * sizeof(int));
    if (v == NULL)
        return 1;
    for (int i = 0; i <= 3; i++)
        v[i] = i * 10;
    printf("%d %d %d\n", v[0], v[1], v[2]);
    free(v);
    return 0;
}
```

```{anywidget} ../widgets/vigilancia.mjs
{"archivo":"datos/vigilancia/23-sanitizers-1.json","config":{"etiqueta":"montón","idea":"Sin herramientas, escribir 4 bytes más allá de un bloque no se nota. ASan para el programa en la línea; Valgrind avisa y lo deja seguir.","titulo":"Cuatro bytes de más","ejecuciones":["sin","asan","valgrind"],"notas":{"sin":"El cuarto <code>int</code> ha caído en bytes que no eran del bloque, pero que no usaba nadie más.","asan":"Al final del informe, el mapa de la «memoria sombra» (apartado 7): <code>00</code> son 8 bytes que se pueden usar, <code>04</code> solo 4 (el bloque tiene 12) y <code>fa</code>, la zona prohibida que ASan pone alrededor de cada bloque. El acceso malo, entre corchetes.","valgrind":"<code>0 bytes after a block of size 12</code>: justo después del final, como dice ASan. Las direcciones son otras: Valgrind coloca los bloques a su manera."}}}
```

Sin herramientas, el programa escribe `0 10 20` y termina bien. El cuarto `int` ha caído justo detrás del bloque, en bytes que nadie más usaba. El error está ahí, pero esta vez no hace daño.

ASan lo para en seco en la línea 9, la escritura, con un informe que se lee de arriba abajo: qué ha pasado (`heap-buffer-overflow`, salirse de un bloque del montón), qué acceso (`WRITE of size 4`), dónde (`#0 … in main … programa.c:9`, la pila de llamadas, como el `backtrace` de gdb) y contra qué bloque: `0 bytes after 12-byte region`, reservado en la línea 5. Valgrind dice lo mismo con otras palabras, `Invalid write of size 4`, pero deja seguir al programa: el `0 10 20` sale después del aviso, y al final cuenta `ERROR SUMMARY: 1 errors`.

### 2 · Memoria que ya no es tuya

:::{tip} Predice
`p` se libera, y luego `q` pide un bloque del mismo tamaño. ¿Qué lee `p[0]`?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *p = malloc(4 * sizeof(int));
    if (p == NULL)
        return 1;
    p[0] = 5;
    free(p);
    int *q = malloc(4 * sizeof(int));
    if (q == NULL)
        return 1;
    q[0] = 7;
    printf("%d\n", p[0]);
    free(q);
    return 0;
}
```

```{anywidget} ../widgets/vigilancia.mjs
{"archivo":"datos/vigilancia/23-sanitizers-2.json","config":{"etiqueta":"usar lo liberado","idea":"Tres ejecuciones, tres resultados: sin herramientas sale el 7 de q; con Valgrind, el 5 de antes; con ASan, nada, porque para el programa antes.","titulo":"Un puntero colgante","ejecuciones":["sin","asan","valgrind"],"notas":{"sin":"El 7 es de <code>q</code>: <code>malloc</code> le ha dado el mismo bloque que acababa de liberar <code>p</code> (capítulo 10).","asan":"ASan no reparte enseguida los bloques liberados: los deja un tiempo apartados, en «cuarentena». Así <code>p</code> sigue señalando memoria marcada como liberada, y la lectura salta.","valgrind":"Valgrind también aparta los bloques liberados: <code>q</code> recibe otro, y <code>p[0]</code> lee el 5 que quedó."}}}
```

GCC ya avisa al compilar (`pointer 'p' may be used after 'free'`), pero solo es un aviso. Sin herramientas, el programa escribe `7`: `malloc` le ha dado a `q` el mismo bloque que acababa de liberar `p` (capítulo 10), así que `p[0]` lee lo de `q`. El resultado depende de cómo reparta `malloc` la memoria, y eso es lo peligroso: con Valgrind, que la reparte de otra manera, sale `5`.

ASan para en la línea 14 con `heap-use-after-free` y cuenta la historia entera del bloque: dónde se liberó (`freed by thread T0 here`, línea 9) y dónde se había reservado (`previously allocated`, línea 5). Valgrind la cuenta igual: `0 bytes inside a block of size 16 free'd`.

### 3 · Una global que pisa a otra

:::{tip} Predice
Es el programa del capítulo 22: `notas[3]` borra `total`. ¿Lo verá ASan? ¿Y Valgrind?
:::

```c
#include <stdio.h>

int notas[3];
int total;

void borra(int n) {
    for (int i = 0; i <= n; i++)
        notas[i] = 0;
}

int main(void) {
    total = 25;
    borra(3);
    printf("total = %d\n", total);
    return 0;
}
```

```{anywidget} ../widgets/vigilancia.mjs
{"archivo":"datos/vigilancia/23-sanitizers-3.json","config":{"etiqueta":"global","idea":"ASan pone zonas prohibidas también entre las variables globales y encuentra el error. Valgrind no comprueba los arrays globales ni los de la pila: no ve nada.","titulo":"El total borrado, otra vez","ejecuciones":["sin","asan","valgrind"],"notas":{"asan":"Con ASan, <code>notas</code> y <code>total</code> ya no están seguidas: entre las dos hay una zona prohibida, y <code>total</code> queda 52 bytes más allá.","valgrind":"Valgrind solo sabe dónde empieza y acaba cada bloque del montón. Una variable global o de la pila no es un bloque: para él, <code>notas[3]</code> es memoria del programa como cualquier otra."}}}
```

ASan lo encuentra: `global-buffer-overflow` en la línea 8, `0 bytes after global variable 'notas'`. Para poder verlo, ASan separa las globales con zonas prohibidas: con ASan, `total` ya no está pegada a `notas`, sino 52 bytes más allá.

Valgrind no ve nada: `total = 0` y `ERROR SUMMARY: 0 errors`. No es un fallo de esta versión: su manual dice que Memcheck, la herramienta de Valgrind que vigila la memoria, comprueba los límites de los bloques del montón, pero no los de los arrays globales ni los de la pila.

### 4 · Un valor que nadie puso

:::{tip} Predice
`s` no empieza en 0. ¿Dirá el programa `suma correcta`?
:::

```c
#include <stdio.h>

int suma_hasta(int n) {
    int s;
    for (int i = 1; i <= n; i++)
        s = s + i;
    return s;
}

int main(void) {
    int t = suma_hasta(3);
    if (t == 6)
        printf("suma correcta\n");
    else
        printf("suma rara\n");
    return 0;
}
```

```{anywidget} ../widgets/vigilancia.mjs
{"archivo":"datos/vigilancia/23-sanitizers-4.json","config":{"etiqueta":"sin inicializar","idea":"Una variable sin valor: ASan no la busca y no ve nada (y hasta cambia el resultado). Valgrind sí: avisa en el if que depende de ella, y dice de dónde salió.","titulo":"Un 0 que estaba de casualidad","ejecuciones":["sin","asan","valgrind"],"notas":{"sin":"En este ordenador, el sitio de <code>s</code> tenía un 0 de antes (restos, capítulo 19), y la suma sale bien por casualidad.","asan":"Con ASan, el marco de <code>suma_hasta</code> está en otro sitio, con otros restos: la misma suma sale mal, y ASan no dice nada, porque no busca valores sin inicializar.","valgrind":"Valgrind sigue la pista a cada bit: sabe que <code>t</code> viene de <code>s</code>, que nunca recibió un valor. No avisa al leerla, sino cuando decide algo con ella: el <code>if</code> de la línea 12. Con <code>--track-origins=yes</code>, dice también de dónde salió: el marco de <code>suma_hasta</code>, en la línea 3."}}}
```

Sin herramientas, sale `suma correcta`: el sitio de `s` en la pila tenía un 0 de antes, por casualidad. Con ASan, el mismo programa escribe `suma rara`, porque con las comprobaciones el marco cambia y los restos son otros. ASan no avisa de nada: leer una variable sin valor no es salirse de ninguna zona.

Valgrind sí: `Conditional jump or move depends on uninitialised value(s)`, en la línea 12. Valgrind lleva la cuenta de qué bytes tienen ya un valor, y no avisa al copiar uno que no lo tiene (`t = s` es una copia), sino cuando el programa decide algo con él: el `if`. Hay un sanitizer para esto, MemorySanitizer, pero es del compilador Clang: GCC no lo tiene (ejercicio 5). Con GCC, la herramienta es Valgrind.

### 5 · Lo que nadie libera

:::{tip} Predice
`copia` reserva memoria para cada copia. ¿Cuántos bytes se quedan sin liberar?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *copia(const char *s) {
    char *c = malloc(strlen(s) + 1);
    if (c == NULL)
        exit(1);
    strcpy(c, s);
    return c;
}

int main(void) {
    char *a = copia("hola");
    char *b = copia("adiós");
    printf("%s %s\n", a, b);
    free(a);
    return 0;
}
```

```{anywidget} ../widgets/vigilancia.mjs
{"archivo":"datos/vigilancia/23-sanitizers-5.json","config":{"etiqueta":"fugas","idea":"Una fuga no se nota mientras el programa va: se ve al final. LeakSanitizer y Valgrind cuentan los bloques que nadie liberó y dicen dónde se reservaron.","titulo":"Siete bytes perdidos","ejecuciones":["sin","asan","valgrind"],"notas":{"asan":"7 bytes: <code>adiós</code> son 6 (la <code>ó</code> ocupa 2 en UTF-8, capítulo 8) más el 0 del final. La pila de la reserva dice el camino: <code>malloc</code>, llamado desde <code>copia</code> en la línea 6, llamada desde <code>main</code> en la línea 15.","valgrind":"Valgrind termina con el código del programa, 0, aunque haya encontrado la fuga: para que falle, hay que pedirlo con <code>--error-exitcode</code>."}}}
```

Las fugas no se notan mientras el programa va. Al terminar, LeakSanitizer, que viene con ASan, busca los bloques que siguen reservados y a los que ya no señala nadie: `Direct leak of 7 byte(s) in 1 object(s)`, reservados en la línea 6 de `copia`, llamada desde la línea 15. Por eso el programa termina con el código 1 aunque haya escrito bien. Valgrind, con `--leak-check=full`, cuenta lo mismo, con el mismo camino: `7 bytes in 1 blocks are definitely lost`.

::::{div}
:class: afondo
### 6 · Lo que no es memoria

:::{tip} Predice
Son dos errores del capítulo 19: un `int` que se desborda y un desplazamiento de 32 bits. ¿Los verá Valgrind?
:::

```c
#include <limits.h>
#include <stdio.h>

int main(void) {
    int x = INT_MAX;
    int y = x + 1;
    unsigned n = 32;
    unsigned z = 1u << n;
    printf("%d %u\n", y, z);
    return 0;
}
```

```{anywidget} ../widgets/vigilancia.mjs
{"archivo":"datos/vigilancia/23-sanitizers-6.json","config":{"etiqueta":"UBSan","idea":"UBSan vigila las operaciones con comportamiento indefinido: avisa en cada una, con la línea y la columna, y deja seguir. Valgrind solo mira la memoria: no ve nada.","titulo":"Dos operaciones prohibidas","ejecuciones":["sin","ubsan","valgrind"],"notas":{"ubsan":"<code>programa.c:6:9</code> es la línea 6, columna 9: el <code>+</code>. Y <code>8:21</code>, el <code>&lt;&lt;</code>.","valgrind":"Para Valgrind, las dos instrucciones son normales: el procesador suma y desplaza sin quejarse (capítulo 19). El comportamiento indefinido es una regla de C, y Valgrind no ve el C, sino el código máquina."}}}
```

UBSan avisa en el momento de cada operación, con línea y columna: `signed integer overflow: 2147483647 + 1 cannot be represented in type 'int'` en la 6, y `shift exponent 32 is too large for 32-bit type 'unsigned int'` en la 8. Y, a diferencia de ASan, deja seguir al programa, que escribe `-2147483648 1`, lo mismo que sin herramientas. Valgrind no ve nada: el procesador sabe sumar y desplazar, y la regla que se rompe es de C, que Valgrind no ve.

### 7 · Cómo vigilan

ASan guarda un byte de **memoria sombra** por cada 8 bytes del programa, que dice cuántos de esos 8 se pueden usar: `00`, los 8; `04`, los 4 primeros; `fa`, ninguno. Antes de cada acceso, el código que añade GCC mira la sombra. Alrededor de cada bloque, de cada array de la pila y de cada global, ASan deja una zona prohibida (*redzone*), y los bloques liberados pasan una cuarentena antes de volver a repartirse. Es el mapa del final del informe del apartado 1. Según su documentación, un programa con ASan va, de media, unas dos veces más lento.

Valgrind traduce el código máquina del programa, poco a poco, a otro que además lleva la cuenta, bit a bit, de qué memoria tiene ya un valor, y byte a byte, de qué memoria se puede usar. Copiar un valor sin inicializar no le preocupa; según su manual, solo comprueba si un valor está inicializado cuando se usa como dirección, cuando decide un salto (un `if`, un bucle) o cuando se pasa al sistema. Con `--track-origins=yes`, que usan los visualizadores, busca además de dónde salió, a cambio de ir la mitad de rápido. Su guía dice que el programa va unas 20 o 30 veces más lento (ejercicio 8).

Las dos maneras no se pueden juntar: ASan y Valgrind se pelean por la memoria (ejercicio 7). Lo habitual es compilar con `-fsanitize=address,undefined` mientras se escribe y se prueba el programa, y pasar Valgrind de vez en cuando, o cuando hay que mirar un ejecutable que no se puede volver a compilar.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Salirse de un array | Sin herramientas, nadie avisa; ASan, casi siempre; Valgrind, si es del montón | `IndexError: list index out of range`, siempre | Siempre: no compila si el índice está a la vista; si no, *panic* `index out of bounds` |
| Usar memoria ya liberada | Sin herramientas, nadie avisa; ASan y Valgrind | No puede pasar: Python libera un objeto cuando ya no lo usa nadie | No compila: `E0382` |
| Valores sin inicializar | Valgrind | No existen: una variable sin valor da `NameError` | No compila: `E0381` |

Comprobado con Python 3.13 y Rust 1.97. En Rust se puede escribir código sin estas comprobaciones, dentro de `unsafe`, y para ese código hay herramientas como las de C.
:::

## Conexiones

- Los capítulos 7, 10, 14 y 19, entre otros, usaron ASan, LeakSanitizer y UBSan de pasada. Aquí se ve qué es cada una y qué se le escapa.
- El capítulo 27 escribe un `malloc` propio. ASan y Valgrind traen cada uno su `malloc`, el que sale en sus informes (`asan_malloc_linux.cpp`, `vgpreload_memcheck`): así saben dónde empieza y acaba cada bloque. Con un `malloc` propio, ese truco ya no sirve.

## La grieta

ASan, UBSan y Valgrind solo ven lo que pasa en la ejecución que vigilan. Si un error está en una rama que el programa no recorre, como `ultimo` con una lista vacía, en el capítulo 22, o en una entrada que nadie probó, no hay informe. Para que lo vean, hay que ejecutar el programa con muchos casos, y que el ordenador compruebe solo que cada uno da lo que debe. Es el capítulo 24, *Probar un programa en C*.

## Ejercicios

1. **En la pila.** En `main`, declara `int v[3];` y rellénalo con `for (int i = 0; i <= 3; i++) v[i] = i;`. ¿Qué pasa sin nada, con ASan y con Valgrind?

2. **Dos veces `free`.** Libera dos veces el mismo bloque de un `int`. ¿Qué dicen glibc, ASan y Valgrind?

3. **Sin buscar fugas.** Ejecuta el programa del apartado 5, compilado con ASan, con `ASAN_OPTIONS=detect_leaks=0 ./programa`. ¿Qué cambia?

4. **El cero que falta.** En el apartado 5, cambia `malloc(strlen(s) + 1)` por `malloc(strlen(s))` y copia solo `"hola"`. ¿Qué dicen ASan y Valgrind? ¿Cuántos bytes escribe `strcpy`?

5. **Arreglado.** Escribe `int s = 0;` en el apartado 4. ¿Qué dice Valgrind? ¿Y qué dice GCC si compilas con `-fsanitize=memory`?

6. **Parar al primero.** Ejecuta el programa del apartado 6, compilado con UBSan, con `UBSAN_OPTIONS=halt_on_error=1 ./programa`. ¿Qué cambia?

::::{div}
:class: afondo
7. **ASan dentro de Valgrind.** Ejecuta con `valgrind` el programa del apartado 5 compilado con `-fsanitize=address`. ¿Qué pasa?

8. **¿Cuánto más lento?** Un programa rellena y suma 100 veces un bloque de un millón de `int`, y mide su tiempo con `clock()`. Compáralo sin nada, con ASan y con Valgrind.
::::

## Solucionario

1. Sin nada, el canario del capítulo 7 lo descubre al salir de `main`: `*** stack smashing detected ***`, y el programa muere con `SIGABRT`. Con ASan, se para antes, en la escritura: `stack-buffer-overflow` en la línea 6, `WRITE of size 4`. Con Valgrind, nada nuevo: no comprueba los arrays de la pila, y sale el mismo `stack smashing detected` que sin nada.
2. glibc lo descubre sola: `free(): double free detected in tcache 2`, y `SIGABRT` (capítulo 10). ASan dice `attempting double-free`, en la línea del segundo `free`, con dónde se liberó la primera vez y dónde se reservó. Valgrind, `Invalid free() / delete / delete[] / realloc()`, con la misma historia.
3. Ya no busca fugas: escribe `hola adiós` y termina con el código 0, sin ningún informe. Las herramientas se pueden ajustar con variables de entorno, sin volver a compilar.
4. ASan: `heap-buffer-overflow`, `WRITE of size 5`, `0 bytes after 4-byte region`, dentro de `strcpy`, llamada desde la línea 9. `strcpy` copia los 4 caracteres de `hola` y el 0 del final, 5 bytes, en un bloque de 4: el 0 se queda fuera (capítulo 8). Valgrind avisa de una escritura de 1 byte (`Invalid write of size 1`), justo después del bloque, y, después, de una lectura de 1 byte en `strlen`, cuando `printf` busca el final de la cadena (GCC lo ha cambiado por `puts`, capítulo 21).
5. `ERROR SUMMARY: 0 errors from 0 contexts`, y `suma correcta`, ahora sin casualidad. GCC no conoce `-fsanitize=memory`: `unrecognized argument to '-fsanitize=' option: 'memory'`. MemorySanitizer es de Clang.
6. UBSan para en el primer error: solo escribe el aviso de la línea 6, y el programa termina con el código 1, sin escribir nada más.

::::{div}
:class: afondo
7. No funciona: `ASan runtime does not come first in initial library list`, y el programa termina con el código 1 sin hacer nada. Valgrind mete sus propias bibliotecas antes que las del programa, y ASan necesita ser la primera.
8. En este ordenador, unas 0,2 s sin nada, entre 0,22 y 0,3 s con ASan y unas 2,3 s con Valgrind: ASan, entre un 10 % y un 50 % más; Valgrind, unas 11 veces más. Cambia de una vez a otra y con cada programa: este hace muy poco aparte de leer y escribir.
::::
