---
title: Variables y tipos
subtitle: Cada valor ocupa bytes
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

En la entrada de un gimnasio hay una pared de taquillas. Cada una tiene un número pintado en la puerta y un tamaño: las pequeñas sirven para unas llaves, las grandes para una mochila. Cuando llegas, te dan una taquilla del tamaño de lo que traes. Lo que guardas dentro cambia cada día; el número y el tamaño, no.

La memoria de un ordenador es una pared de taquillas de un **byte** cada una, numeradas una detrás de otra. El número de cada taquilla es su **dirección**.

## La pregunta

Cuando un programa guarda un número, ¿dónde lo guarda? ¿Cuánto ocupa? ¿Y qué pasa si el número no cabe?

## La idea

Una **variable** es un nombre para un trozo de memoria. Al declararla, le dices a C dos cosas: su nombre y su **tipo**.

```c
int edad = 17;
```

El tipo, `int`, decide tres cosas:

1. **Cuántos bytes ocupa.** Un `int` ocupa 4.
2. **Qué valores caben.** En 4 bytes caben unos 4 300 millones de valores distintos.
3. **Cómo se leen esos bytes.** Los mismos bytes significan una cosa en un `int` y otra en un `float`.

Las variables de una función viven en su marco de la pila, y cada una tiene su dirección. El operador `sizeof` dice cuántos bytes ocupa una variable o un tipo.

## Construcción

### 1 · Una variable

:::{tip} Predice
`edad` vale 17. ¿Qué bytes hay en la memoria? ¿Y cuando valga 18?
:::

```c
#include <stdio.h>

int main(void) {
    int edad = 17;
    printf("Tengo %d años\n", edad);
    edad = edad + 1;
    printf("El año que viene, %d\n", edad);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/02-variables-1.json","config":{"etiqueta":"int","idea":"Una variable es un sitio de la memoria con nombre. Asignarle un valor es cambiar los bytes que hay en ese sitio.","titulo":"Una variable en la pila"}}
```

Antes de la línea 4, `edad` ya tiene su sitio en el marco de `main`: 4 bytes en una dirección concreta. Pero sale en gris, y lo que hay en esos bytes son restos de lo que había antes en esa memoria. Hasta que una línea le da un valor, una variable de C no vale nada que se pueda usar.

Después, los bytes son `11 00 00 00`. Están en **hexadecimal**, en base 16, dos cifras por byte: `11` en hexadecimal es 1 · 16 + 1 = 17. Los otros tres bytes son ceros. Con `edad = edad + 1` cambia el primero: `12`, que es 18.

El signo `=` de C no es el igual de las matemáticas: es una orden. «Calcula lo de la derecha y guárdalo en la variable de la izquierda». Por eso `edad = edad + 1` tiene sentido: lee 17, suma 1 y guarda 18 en el mismo sitio.

### 2 · Cada tipo, su tamaño

C tiene tipos para enteros de varios tamaños, para números con decimales y para verdadero o falso.

| Tipo | Para qué | Bytes (Linux, x86-64) |
|---|---|---|
| `char` | un carácter, o un entero muy pequeño | 1 |
| `short` | un entero pequeño | 2 |
| `int` | un entero | 4 |
| `long` | un entero grande | 8 |
| `float` | un número con decimales | 4 |
| `double` | un número con decimales, más preciso | 8 |
| `bool` | `true` o `false` | 1 |

El estándar de C no fija casi ningún tamaño: solo que `char` ocupa 1 byte, unos mínimos para cada tipo y que cada entero es, como poco, tan grande como el anterior. Estos son los de Linux en un procesador x86-64. En Windows, por ejemplo, un `long` ocupa 4 bytes.

:::{tip} Predice
¿Cuántos bytes ocupan, entre las siete variables, en la pila?
:::

```c
#include <stdio.h>

int main(void) {
    char letra = 'A';
    short pequeno = 1000;
    int edad = 17;
    long poblacion = 1'702'814;
    float precio = 2.5f;
    double pi = 3.141592653589793;
    bool aprobado = true;
    printf("%c %d %d %ld\n", letra, pequeno, edad, poblacion);
    printf("%.2f %.15f %d\n", precio, pi, aprobado);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/02-variables-2.json","config":{"etiqueta":"sizeof","idea":"Cada tipo ocupa un número fijo de bytes, y cada variable tiene su sitio en el marco de la función.","titulo":"Siete tipos"}}
```

Entre todas suman 1 + 2 + 4 + 8 + 4 + 8 + 1 = 28 bytes. Cada tipo tiene su formato en `printf`: `%ld` para un `long`, y `%.2f` o `%.15f` para escribir un número con 2 o con 15 decimales. Fíjate también en tres detalles del programa.

- `1'702'814` son los habitantes de Barcelona el 1 de enero de 2024, según el padrón municipal, escritos con **separadores de cifras**. El apóstrofo no cambia el número: solo ayuda a leerlo. Es una novedad de C23.
- `2.5f` lleva una `f` para que sea un `float`. Sin ella, `2.5` sería un `double`.
- `bool`, `true` y `false` son palabras de C desde C23. Antes había que escribir `#include <stdbool.h>`. `printf` escribe `true` como 1, porque para C un `bool` es un número que solo puede valer 0 o 1.

### 3 · Un `char` es un número

Las comillas simples, `'A'`, no guardan una letra: guardan su **código**, un número. En el código ASCII, la `A` es el 65, la `B` el 66, y así hasta la `Z`. `%c` escribe el carácter de ese código; `%d`, el número.

:::{tip} Predice
¿Qué escribe la línea 6?
:::

```c
#include <stdio.h>

int main(void) {
    char letra = 'A';
    letra = letra + 2;
    printf("%c %d\n", letra, letra);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/02-variables-3.json","config":{"etiqueta":"char","idea":"Un char es un byte con un número dentro. Si lo escribes como carácter, sale la letra de ese código.","titulo":"Letras que son números"}}
```

`'A' + 2` es 65 + 2 = 67, que es la `C`. En la memoria solo hay un byte, `43` en hexadecimal. Que sea una letra o un número depende de cómo lo escribas.

### 4 · Cuando no cabe

Un `unsigned char` es un byte sin signo: guarda enteros de 0 a 255. ¿Qué pasa si vale 255 y le sumas 1?

:::{tip} Predice
`c` empieza valiendo 254. ¿Cuánto vale después de sumarle 1 dos veces?
:::

```c
#include <stdio.h>

int main(void) {
    unsigned char c = 254;
    c = c + 1;
    c = c + 1;
    printf("%d\n", c);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/02-variables-4.json","config":{"etiqueta":"desbordamiento","idea":"En un byte caben 256 valores. Al pasar del último, se vuelve a empezar desde 0, como el cuentakilómetros de un coche viejo.","titulo":"Un byte que se da la vuelta"}}
```

254 es `fe`; 255 es `ff`, el byte lleno. Y 255 + 1 es 256, que necesita un noveno bit. No hay sitio para él, así que se pierde, y queda `00`. C no avisa ni para el programa: los tipos sin signo dan la vuelta, y eso está escrito en el estándar.

:::{warning} Con signo es otra historia
Si una variable **con signo**, como un `int`, se pasa de su máximo, el estándar no dice qué pasa: es **comportamiento indefinido**. El programa puede dar un número negativo, o el compilador puede suponer que nunca ocurre y hacer otra cosa. Se ve en el capítulo 19.
:::

### 5 · 0.1 no cabe

Con los decimales pasa algo parecido, pero más escondido. Un `float` o un `double` guardan los números en **binario**, y en binario 0.1 tiene infinitas cifras, como 1/3 en decimal. Hay que cortar en algún sitio.

:::{tip} Predice
Si escribes 0.1 con 20 decimales, ¿salen 19 ceros y un 1?
:::

```c
#include <stdio.h>

int main(void) {
    float f = 0.1f;
    double d = 0.1;
    printf("%.20f\n", f);
    printf("%.20f\n", d);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/02-variables-5.json","config":{"etiqueta":"float y double","idea":"Un float o un double guardan el número binario más cercano al que escribes, no ese número. Con más bytes, más cerca.","titulo":"El 0.1 que de verdad se guarda"}}
```

Debajo de los bytes de cada variable, el visualizador dice el número que guardan **exactamente**. El `float`, con 4 bytes, guarda 0.100000001490116…, y falla en la novena cifra decimal. El `double`, con 8 bytes, guarda 0.1000000000000000055…, y falla en la decimoctava. Ninguno guarda 0.1.

Por eso en C, y en casi todos los lenguajes, `0.1 + 0.2` no da exactamente 0.3. Para cuentas de dinero se usan enteros: los céntimos.

::::{div}
:class: afondo
### 6 · Los bytes, al revés

Mira otra vez los bytes de `edad` en el apartado 1: `11 00 00 00`. El byte menos importante, el de las unidades, va **primero**. Los procesadores x86-64 guardan así los enteros, y se llama **little-endian**: el extremo pequeño, delante. Con 258, que es 1 · 256 + 2, se ve mejor.

:::{tip} Predice
`m` vale −1 y `u` vale 4 294 967 295. ¿Qué bytes tiene cada una?
:::

```c
#include <stdio.h>

int main(void) {
    int n = 258;
    int m = -1;
    unsigned int u = 4294967295;
    printf("%d %d %u\n", n, m, u);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/02-variables-6.json","config":{"etiqueta":"little-endian","idea":"Los bytes de un entero se guardan del menos importante al más importante. Y los mismos bytes dan números distintos según el tipo.","titulo":"El orden de los bytes"}}
```

258 se guarda `02 01 00 00`: primero el 2, después el 1 de los 256.

`m` y `u` tienen los **mismos bytes**, `ff ff ff ff`. Leídos como `unsigned int` son 4 294 967 295, el mayor que cabe en 4 bytes. Leídos como `int` son −1. Los enteros con signo usan el **complemento a dos**: el bit más alto cuenta como −2³¹ en lugar de +2³¹. Desde C23, el estándar lo exige: antes, un compilador podía guardar los negativos de otra forma.

Mira también las direcciones del apartado 2. GCC no ha colocado las variables en el orden en que están escritas. Cada una está en una dirección múltiplo de su tamaño, y entre todas no queda ningún byte suelto: los dos tipos de 1 byte, `letra` y `aprobado`, han acabado juntos. El estándar se lo permite: dónde va cada variable lo decide el compilador.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Un entero | `int edad = 17;` | `edad = 17` | `let edad: i32 = 17;` |
| Quién decide el tipo | Tú, al declarar | El valor | Tú, o lo deduce el compilador |
| Cuánto ocupa | 4 bytes | 28 bytes: un objeto con su tipo y su contador de usos (`sys.getsizeof(17)`) | 4 bytes |
| 255 + 1 en un byte | Con `unsigned char`, da 0 | No hay bytes fijos: da 256 | Con `u8`, el programa se para: `attempt to add with overflow`. Si el compilador lo ve venir, ni siquiera compila |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97 (en Rust, compilando en modo de depuración, el de `rustc` sin `-O`). C y Rust dejan los bytes a la vista y el tamaño lo fija el tipo. Python esconde la memoria: un entero crece todo lo que haga falta. Ante un byte que no da más de sí, C se da la vuelta sin decir nada y Rust se para y lo dice.
:::

## Conexiones

- El problema del 0.1 es el mismo del [capítulo sobre la precisión del libro de MATLAB](https://matlab.antonychanes.com/capitulos/precision). MATLAB trabaja con `double`, como el `double` de C.
- Los tipos con tamaño fijo vuelven en el [libro de SQL](https://sql.antonychanes.com): `integer` ocupa 4 bytes en PostgreSQL, como un `int`.

## La grieta

Cada variable tiene una dirección, y el visualizador la enseña. Pero el programa todavía no la usa para nada. ¿Puede un programa saber dónde está su variable? ¿Puede guardar esa dirección en otra variable y usarla para cambiar la primera desde lejos? Es la idea más importante de C, la de los punteros, y llega en el capítulo 6. Antes hay que saber cómo se mezclan los tipos en una cuenta: el capítulo 3.

## Ejercicios

1. **Los tamaños.** Escribe un programa que diga cuántos bytes ocupan `char`, `short`, `int`, `long`, `long long`, `float`, `double` y `bool`. Usa `sizeof(int)` y escríbelo con `%zu`.

2. **Cuentas en una variable.** ¿Cuánto vale `x` al final, y qué bytes tiene?

   ```c
   int x = 7;
   x = x * 2;
   x = x - 3;
   ```

3. **Letras y cifras.** ¿Qué escribe `printf("%c %d\n", 'a' - 32, '7' - '0');`? En ASCII, las minúsculas van 32 posiciones detrás de las mayúsculas, y las cifras del `'0'` al `'9'` van seguidas.

4. **Otra vuelta.** `unsigned char c = 250; c = c + 10;` ¿Cuánto vale `c`?

5. **0.1 + 0.2.** ¿Qué escribe `printf("%d\n", 0.1 + 0.2 == 0.3);`? `==` compara dos valores y da 1 si son iguales y 0 si no. ¿Y `printf("%.17f\n", 0.1 + 0.2);`?

6. **Los bytes de 1000.** ¿Qué bytes guarda `int n = 1000;`? Pista: 1000 = 3 · 256 + 232, y 232 es `e8` en hexadecimal.

::::{div}
:class: afondo
7. **Restar a cero.** `unsigned int u = 0; u = u - 1;` ¿Cuánto vale `u`, y qué bytes tiene? ¿Qué número son esos bytes en un `int`?

8. **Un `float` que no llega.** ¿Qué escribe `printf("%.1f\n", 16777217.0f);`? Un `float` guarda 24 cifras binarias significativas, y 16 777 217 es 2²⁴ + 1.
::::

## Solucionario

1. Con `printf("%zu %zu %zu %zu %zu %zu %zu %zu\n", sizeof(char), sizeof(short), sizeof(int), sizeof(long), sizeof(long long), sizeof(float), sizeof(double), sizeof(bool));` sale `1 2 4 8 8 4 8 1` en Linux x86-64. `sizeof` da un `size_t`, un entero sin signo, y su formato es `%zu`.
2. 7 · 2 = 14 y 14 − 3 = 11. Los bytes son `0b 00 00 00`: 11 en hexadecimal es `b`, y el byte de las unidades va primero.
3. `A 7`. `'a'` es 97 y 97 − 32 = 65, la `A`. `'7' - '0'` es la distancia entre los dos códigos, 55 − 48 = 7: así se convierte una cifra escrita en el número que representa.
4. 4. 250 + 10 = 260, y en un byte solo caben del 0 al 255: 260 − 256 = 4.
5. Escribe `0`: no son iguales. Con 17 decimales, `0.30000000000000004`. Ni 0.1 ni 0.2 se guardan exactos, y sus errores no se compensan.
6. `e8 03 00 00`. Primero el byte de las unidades, 232; después el de los 256, que es 3.

::::{div}
:class: afondo
7. `u` vale 4 294 967 295, el mayor `unsigned int`, con los bytes `ff ff ff ff`. Restar 1 a 0 da la vuelta hacia atrás. Los mismos bytes en un `int` son −1.
8. `16777216.0`. Con 24 cifras binarias, entre 2²⁴ y 2²⁵ un `float` solo puede guardar números pares. 16 777 217 está justo en medio de dos, y en un empate gana el que tiene un 0 en la última de sus 24 cifras binarias: 16 777 216.
::::
