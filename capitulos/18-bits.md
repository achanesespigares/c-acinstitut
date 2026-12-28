---
title: Bits y bytes
subtitle: Cada byte son ocho interruptores
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

En el capítulo 2, cada variable resultó ser una fila de bytes: `int edad = 17` es `11 00 00 00`, en hexadecimal y con el byte de menos peso primero, y −1 es `ff ff ff ff`. Desde entonces, el visualizador ha enseñado los bytes de todo.

Pero un byte no es la pieza más pequeña. Son 8 **bits**, ocho interruptores que valen 0 o 1, y C deja leer y cambiar cada uno por separado.

## La pregunta

¿Cómo se escribe un número bit a bit? ¿Qué pasa con los bits al cambiar el signo o al multiplicar por 2? ¿Y cómo se enciende o se apaga un solo bit sin tocar los demás?

## La idea

Un número en **binario**, en base 2, se escribe con ceros y unos, y cada cifra vale el doble que la de su derecha: `1011` es 8 + 0 + 2 + 1 = 11. Desde C23, un número se puede escribir así en el programa, `0b1011`, y `printf` lo escribe en binario con `%b`.

El hexadecimal es binario abreviado: cada cifra hexadecimal son exactamente 4 bits, y cada byte, dos cifras. `0xB` es `1011`, y `0xFF` son ocho unos.

Seis operadores trabajan bit a bit:

- `&` («y») deja a 1 los bits que están a 1 en los dos números;
- `|` («o») deja a 1 los que están a 1 en alguno;
- `^` («o exclusivo») deja a 1 los que son distintos;
- `~` da la vuelta a todos;
- `<<` y `>>` los desplazan a la izquierda o a la derecha.

Con ellos y una **máscara**, un número escrito para señalar unos bits concretos, se enciende, se apaga o se lee cualquier bit.

## Construcción

En este capítulo, el visualizador enseña también los **bits** de cada entero. Van con el bit de más peso primero, como se escribe un número, en grupos de 8: un grupo por byte. Fíjate en que los bytes siguen en el orden de la memoria, con el de menos peso primero, así que los grupos de bits salen en el orden contrario.

### 1 · Contar en binario

:::{tip} Predice
¿Cómo se escriben en binario los números del 0 al 5? ¿Qué bit cambia en cada paso?
:::

```c
#include <stdio.h>

int main(void) {
    for (unsigned int i = 0; i < 6; i++)
        printf("%u = %03b\n", i, i);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/18-bits-1.json","config":{"bits":true,"etiqueta":"binario","idea":"Contar en binario es contar con dos cifras: cuando un bit pasa de 1 a 0, se lleva una al de su izquierda.","titulo":"Del 0 al 5"}}
```

El programa escribe `0 = 000`, `1 = 001`, `2 = 010`, `3 = 011`, `4 = 100` y `5 = 101`. `%03b` escribe el número en binario con al menos 3 cifras, rellenando con ceros por delante.

Mira los bits de `i` en la memoria al pasar de 3 a 4: `011` se convierte en `100`. Es lo mismo que pasa en decimal de 99 a 100: el bit de las unidades no puede llegar a 2, vuelve a 0 y se lleva una, que a su vez se lleva otra.

`%b` es de C23. glibc, la biblioteca de C de Ubuntu, lo tiene desde su versión 2.35, y la de este libro es la 2.39.

### 2 · Dar la vuelta a los bits

:::{tip} Predice
`~x` cambia cada 0 por 1 y cada 1 por 0. Si `x` vale 5, ¿cuánto vale `~x`? ¿Y `~x + 1`?
:::

```c
#include <stdio.h>

int main(void) {
    int x = 5;
    int y = ~x;
    int z = ~x + 1;
    printf("%d %d %d\n", x, y, z);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/18-bits-2.json","config":{"bits":true,"etiqueta":"complemento a dos","idea":"Con el complemento a dos, cambiar de signo es dar la vuelta a todos los bits y sumar 1.","titulo":"−6 y −5"}}
```

`5` son 29 ceros y `101`. `~x` da la vuelta a los 32 bits: 29 unos y `010`. Con el bit de más peso a 1, el número es negativo: vale −6. Y `~x + 1` es −5, el contrario de 5.

Es el **complemento a dos**, la forma de guardar los negativos que, desde C23, es la única que permite el estándar de C (capítulo 2). En ella, el bit de más peso de un `int` vale −2³¹ en lugar de +2³¹, y cambiar de signo es siempre lo mismo: dar la vuelta a los bits y sumar 1. Por eso −1 tiene todos los bits a 1.

### 3 · Desplazar

:::{tip} Predice
`x` vale 3. ¿Cuánto vale después de `x << 1`, y después de `x << 3`? ¿Y `x >> 2`?
:::

```c
#include <stdio.h>

int main(void) {
    unsigned int x = 3;
    x = x << 1;
    x = x << 3;
    unsigned int y = x >> 2;
    int n = -8;
    int m = n >> 1;
    printf("%u %u %d\n", x, y, m);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/18-bits-3.json","config":{"bits":true,"etiqueta":"desplazar","idea":"Correr los bits un sitio a la izquierda multiplica por 2; a la derecha, divide por 2.","titulo":"Multiplicar sin multiplicar"}}
```

`3` es `11`. `x << 1` corre los bits un sitio a la izquierda y entra un 0 por la derecha: `110`, que es 6. `x << 3` los corre tres sitios más: `110000`, 48. Cada sitio a la izquierda multiplica por 2. `x >> 2` los corre dos sitios a la derecha, y los dos de la derecha se pierden: `1100`, 12, que es 48 entre 4.

Con un negativo, `>>` tiene un problema: ¿qué entra por la izquierda? El estándar de C deja que lo decida cada compilador. GCC copia el bit de signo, así que `-8 >> 1` da −4, que también es −8 dividido entre 2 (con un impar, `>>` redondea hacia abajo y `/`, hacia el cero). Y correr un número tantos sitios como bits tiene, o más, no está permitido: `x << 32` con un `unsigned int` de 32 bits es **comportamiento indefinido**, el tema del capítulo 19.

### 4 · Banderas en un solo número

:::{tip} Predice
`permisos` guarda tres permisos, uno en cada bit. ¿Qué escribe el programa?
:::

```c
#include <stdio.h>

#define LEER 0b001u
#define ESCRIBIR 0b010u
#define EJECUTAR 0b100u

int main(void) {
    unsigned int permisos = 0;
    permisos = permisos | LEER | ESCRIBIR;
    permisos = permisos & ~ESCRIBIR;
    permisos = permisos ^ EJECUTAR;
    if (permisos & LEER)
        printf("puede leer\n");
    if (!(permisos & ESCRIBIR))
        printf("no puede escribir\n");
    printf("%03b\n", permisos);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/18-bits-4.json","config":{"bits":true,"etiqueta":"máscaras","idea":"| enciende bits, & con ~ los apaga, ^ los cambia y & los lee. Cada uno toca solo los bits de su máscara.","titulo":"Tres permisos en tres bits"}}
```

Cada permiso es un bit: `LEER` es el de las unidades, `ESCRIBIR` el siguiente y `EJECUTAR` el tercero. Son **banderas**: cada bit dice sí o no a una cosa.

- `| LEER | ESCRIBIR` **enciende** los dos bits: `011`.
- `& ~ESCRIBIR` **apaga** uno. `~ESCRIBIR` tiene todos los bits a 1 menos el de escribir, y `&` deja como estaba todo lo demás: `001`.
- `^ EJECUTAR` **cambia** un bit: si estaba apagado, lo enciende: `101`. Otro `^` igual lo volvería a apagar.
- `permisos & LEER` **lee** un bit: da 0 si está apagado y otra cosa si está encendido, y en un `if`, cualquier cosa que no sea 0 es verdad.

El programa escribe `puede leer`, `no puede escribir` y `101`. La `u` de `0b001u` hace que la máscara sea `unsigned`: con los bits, es más seguro no tener signo que pueda cambiar al dar la vuelta.

### 5 · Sacar un byte de un número

:::{tip} Predice
Un color se guarda en tres bytes: rojo, verde y azul. En `0xFF8800`, ¿cuánto vale cada uno?
:::

```c
#include <stdio.h>

int main(void) {
    unsigned int color = 0xFF8800;
    unsigned int rojo = (color >> 16) & 0xFF;
    unsigned int verde = (color >> 8) & 0xFF;
    unsigned int azul = color & 0xFF;
    unsigned int otro = (azul << 16) | (verde << 8) | rojo;
    printf("%u %u %u %06X\n", rojo, verde, azul, otro);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/18-bits-5.json","config":{"bits":true,"etiqueta":"bytes","idea":"Con >> se baja el byte que quieres a la derecha del todo, y con & 0xFF se borra todo lo demás.","titulo":"Rojo, verde y azul"}}
```

Cada pareja de cifras hexadecimales es un byte: `FF`, `88` y `00`. Para sacar el rojo, `color >> 16` baja sus 8 bits a la derecha del todo, y `& 0xFF` borra lo que quede a su izquierda. Da 255. El verde baja 8 sitios y es `0x88`, 136. El azul ya está abajo: 0.

`otro` hace lo contrario: sube cada byte a su sitio con `<<` y los junta con `|`. Con el rojo y el azul cambiados de sitio, el programa escribe `255 136 0 0088FF`.

::::{div}
:class: afondo
### 6 · Un `float` por dentro

En el capítulo 9 vimos los bytes de 1.0f a través de una `union`. Un `float` son 32 bits en tres partes, según la norma IEEE 754: el bit de más peso es el **signo**, los 8 siguientes el **exponente**, y los 23 de abajo la **mantisa**. Salvo el cero y unos pocos casos especiales, el número vale (1 + mantisa / 2²³) · 2^(exponente − 127), con un signo menos delante si el bit de signo está a 1.

:::{tip} Predice
0.1 no se puede escribir en binario con un número finito de cifras, como 1/3 en decimal. ¿Qué número guarda de verdad `0.1f`?
:::

```c
#include <stdio.h>
#include <stdint.h>
#include <string.h>

int main(void) {
    float f = 0.1f;
    uint32_t bits = 0;
    memcpy(&bits, &f, sizeof bits);
    uint32_t signo = bits >> 31;
    uint32_t exponente = (bits >> 23) & 0xFF;
    uint32_t mantisa = bits & 0x7FFFFF;
    printf("%u %u %06X\n", signo, exponente, mantisa);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/18-bits-6.json","config":{"bits":true,"etiqueta":"IEEE 754","idea":"Un float es signo, exponente y mantisa. 0.1 no cabe exacto: se guarda el número más cercano que cabe en 32 bits.","titulo":"Lo que guarda 0.1f"}}
```

`memcpy` copia los 4 bytes del `float` en un `uint32_t`, que es un entero sin signo de exactamente 32 bits. Así se pueden leer los bits con `>>` y `&`: `bits` vale `0x3DCCCCCD`. El signo es 0, el exponente 123 y la mantisa `0x4CCCCD`.

El número es (1 + 0x4CCCCD / 2²³) · 2^(123 − 127), es decir, 1,6000000238… · 2⁻⁴, y da 0,100000001490116119384765625: el «exactamente» que el visualizador enseña junto a `f`. Es el número más cercano a 0,1 que cabe en un `float`. Los `CCCC` de la mantisa son la repetición sin fin de 0,1 en binario, cortada a 23 bits y redondeada hacia arriba en el último.

Para mirar los bits de un `float` se usa `memcpy` y no `*(uint32_t *) &f`: leer un `float` como si fuera un entero a través de un puntero de otro tipo rompe las reglas de C, aunque muchas veces funcione. Es otro caso del capítulo 19.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Cuántos bits tiene un entero | Fijo: 32 en un `int` | Los que haga falta: `2**70` es `1180591620717411303424` | Fijo: `i32`, `u8`… |
| Pasarse del máximo sin signo | Da la vuelta: 252 + 6 en un `unsigned char` es 2 | No hay máximo | Mientras se depura, el programa se para; `wrapping_add` da la vuelta |
| Escribir en binario | `0b1011` y `%b` | `0b1011` y `bin(258)`, que da `0b100000010` | `0b1011` y `{:b}`, que da `100000010` |
| Los bytes de 258 | Con un `unsigned char *` | `(258).to_bytes(4, "little")`: `02 01 00 00` | `258i32.to_le_bytes()`: `[2, 1, 0, 0]` |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. En Python, un entero no tiene un número fijo de bits, y los negativos se comportan como si tuvieran infinitos unos a la izquierda: `-1 & 0xFF` da 255. En Rust, si un `u8` vale 252 y le sumas 6, el programa se para con `attempt to add with overflow` cuando se compila para depurar, que es como compila `rustc` si no se le pide optimizar. Y `struct.pack("<f", 0.1)` da en Python los mismos 4 bytes que C: `cd cc cc 3d`.
:::

## Conexiones

- Los archivos binarios del capítulo 16 guardan los bytes en el orden de la memoria. Otro ordenador que los guarde al revés leería otros números: el ejercicio 8 enseña cómo se ponen de acuerdo los programas que hablan por la red.
- En el proyecto del capítulo 27, tu `malloc` redondeará cada tamaño a un múltiplo de 16 con una máscara, como el ejercicio 6.

## La grieta

Dos veces en este capítulo ha salido lo mismo: correr un número 32 sitios o más, y leer un `float` a través de un puntero a entero, no están permitidos, aunque el programa compile. Y en el capítulo 2, pasarse del máximo de un `int` tampoco. ¿Qué hace un programa con algo que el estándar no define, y qué hace GCC cuando cree que eso no puede pasar? Es el capítulo 19, *Comportamiento indefinido*.

## Ejercicios

1. **Los bytes de un número.** ¿En qué orden están en la memoria los bytes de `int n = 0x12345678;`? Compruébalo recorriéndolos con un `unsigned char *`.

2. **−5 en hexadecimal.** ¿Qué escribe `printf("%08x\n", (unsigned) -5)`? ¿Cuáles son los 4 bytes de −5, en el orden de la memoria? Comprueba que `~5 + 1` da −5.

3. **Par y potencia de 2.** Con `&`, escribe una condición que diga si `n` es par, y otra que diga si es una potencia de 2, usando `n & (n - 1)`. Pruébalas con 1, 6, 8, 64 y 96.

4. **Contar unos.** Escribe `unos(x)`, que cuente cuántos bits a 1 tiene un `unsigned int`, mirando el de abajo con `& 1` y corriéndolo con `>> 1`. ¿Cuántos tiene `0b10110`? Compáralo con `stdc_count_ones`, de `<stdbit.h>`.

5. **Encender y apagar.** `x` vale `0b1010`. ¿Cuánto vale después de `x = x ^ (1u << 2)`? ¿Y si lo repites?

6. **Máscaras para redondear.** Con `x = 45`, ¿cuánto valen `x & 0xF`, `x & ~7u` y `(x + 7) & ~7u`? ¿Qué hace cada una?

::::{div}
:class: afondo
7. **Otros dos `float`.** Con el programa del apartado 6, saca el signo, el exponente y la mantisa de `1.0f` y de `-2.5f`. Comprueba con la fórmula que dan esos números.

8. **El orden de la red.** Los protocolos de internet mandan los números con el byte de más peso primero. Escribe una función que diga si tu ordenador es *little-endian*, mirando el primer byte de un `unsigned int` que vale 1. Después, ¿qué bytes tiene `htonl(258)`, de `<arpa/inet.h>`? ¿Y qué da `ntohl` sobre el resultado?
::::

## Solucionario

1. `78 56 34 12`: el byte de menos peso, `78`, va primero. `for (int i = 0; i < 4; i++) printf("%02x ", b[i]);` con `unsigned char *b = (unsigned char *) &n;`.
2. Escribe `fffffffb`. En la memoria, `fb ff ff ff`. Es 5, `00000101` en el byte de abajo, con los bits al revés (`11111010`) y 1 más (`11111011`, `fb`). `~5 + 1` da −5.
3. Par: `(n & 1) == 0`, porque el bit de las unidades es el único impar. Potencia de 2: `n != 0 && (n & (n - 1)) == 0`. Una potencia de 2 tiene un solo bit a 1, y restarle 1 apaga ese bit y enciende todos los de su derecha, así que no comparten ninguno. 1 es impar y potencia de 2; 6, par y no; 8 y 64, pares y potencias de 2; 96, par y no.
4. `int unos(unsigned int x) { int n = 0; while (x != 0) { n = n + (x & 1); x = x >> 1; } return n; }`. `0b10110` tiene 3 unos, y `stdc_count_ones(0b10110u)` también da 3. `<stdbit.h>` es de C23, y glibc lo tiene desde su versión 2.39.
5. `1u << 2` es `0100`, y `^` cambia ese bit: `1110`, 14. Si lo repites, vuelve a `1010`, 10. Hacer `^` dos veces con la misma máscara deja el número como estaba.
6. `x & 0xF` es 13: se queda con los 4 bits de abajo, que es el resto de dividir entre 16. `x & ~7u` es 40: apaga los 3 bits de abajo, y redondea hacia abajo a un múltiplo de 8. `(x + 7) & ~7u` es 48: redondea hacia arriba a un múltiplo de 8.

::::{div}
:class: afondo
7. `1.0f` es `3F800000`: signo 0, exponente 127, mantisa 0, y (1 + 0) · 2⁰ = 1. `-2.5f` es `C0200000`: signo 1, exponente 128, mantisa `0x200000`, que es 0,25 · 2²³. Da −(1 + 0,25) · 2¹ = −2,5. La solución completa está en [`comprobaciones/18-bits-h.c`](https://github.com/achanesespigares/c-acinstitut/blob/main/comprobaciones/18-bits-h.c).
8. `int es_little_endian(void) { unsigned int uno = 1; unsigned char *b = (unsigned char *) &uno; return b[0] == 1; }` da 1 en x86-64. `htonl(258)` tiene los bytes `00 00 01 02`, con el de más peso primero, y `ntohl` lo devuelve a 258. En un ordenador que ya guarde los números así, las dos funciones no cambian nada.
::::
