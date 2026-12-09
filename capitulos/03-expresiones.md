---
title: Expresiones y conversiones
subtitle: De qué tipo es una cuenta
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

Una alumna tiene un 7, un 8 y otro 8. Su media es 23 / 3, un 7,67, que en el boletín se redondea a 8. Escribes un programa en C para calcularla y te sale un 7 redondo. El programa no ha fallado: ha hecho exactamente lo que le has pedido. Le has pedido una cuenta entre enteros.

## La pregunta

Cuando una cuenta mezcla números de tipos distintos, ¿de qué tipo es el resultado? ¿Y cuándo pierde decimales, o algo peor?

## La idea

En C, cada **expresión** tiene un tipo, no solo cada variable. `7 + 8` es un `int`; `7 + 8.0` es un `double`. El tipo de una cuenta lo deciden sus operandos, antes de mirar dónde se va a guardar el resultado.

Las reglas, en lo esencial, son tres:

1. **Entre dos enteros, el resultado es entero.** Y una división entera pierde los decimales.
2. **Si los dos operandos son de tipos distintos, el «pequeño» se convierte en el «grande»** antes de operar. Un `int` y un `double` dan un `double`.
3. **Al guardar un valor en una variable, se convierte al tipo de la variable**, aunque pierda algo por el camino.

Para cambiar el tipo a propósito se usa una **conversión explícita**, un *cast*: `(double) n` es el valor de `n` convertido en `double`.

## Construcción

### 1 · La media que no cuadra

:::{tip} Predice
`mal` y `bien` son `double`. ¿Por qué una vale 7 y la otra 7.67?
:::

```c
#include <stdio.h>

int main(void) {
    int a = 7;
    int b = 8;
    int c = 8;
    double mal = (a + b + c) / 3;
    double bien = (a + b + c) / 3.0;
    printf("%f %f\n", mal, bien);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/03-expresiones-1.json","config":{"etiqueta":"división entera","idea":"El tipo de una cuenta se decide por sus operandos, no por la variable donde la guardas. Un entero entre un entero da un entero.","titulo":"La media de tres notas"}}
```

En la línea 7, `(a + b + c) / 3` es 23 / 3 entre dos `int`, y da el `int` 7. Que después se guarde en un `double` no lo arregla: cuando llega a `mal`, el 7 ya ha perdido los decimales, y se guarda como 7.0.

En la línea 8, `3.0` es un `double`. Por la regla 2, el 23 se convierte en 23.0 antes de dividir, y la división ya es con decimales: 7.666….

Hay una tercera forma, sin cambiar el 3: `(double) (a + b + c) / 3`. El *cast* convierte la suma en `double`, y el 3 lo sigue por la regla 2.

### 2 · Al guardar, se corta

La regla 3 actúa en cada asignación.

:::{tip} Predice
¿Qué valen `n` y `m`: 4 y −4, o 3 y −3?
:::

```c
#include <stdio.h>

int main(void) {
    int n = 3.99;
    int m = -3.99;
    double d = 7;
    printf("%d %d %f\n", n, m, d);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/03-expresiones-2.json","config":{"etiqueta":"conversión al guardar","idea":"Un double que se guarda en un int pierde los decimales: se cortan, no se redondean. Un int que se guarda en un double no pierde nada.","titulo":"De double a int y al revés"}}
```

Al pasar de `double` a `int`, C **corta** los decimales, hacia el cero: 3.99 se queda en 3, y −3.99 en −3. No redondea. Para redondear hay que pedirlo, por ejemplo con la función `round` de `<math.h>`.

Fíjate en la terminal: GCC no dice nada, ni con `-Wall -Wextra`. Perder decimales al guardar es legal en C. Si quieres que avise, la opción es `-Wconversion`.

`double d = 7` va en la otra dirección y no pierde nada: el 7 entero se guarda como 7.0. Mira los bytes: no se parecen en nada a los de un `int` 7, porque un `double` guarda el número de otra forma.

### 3 · Quién va primero

En `2 + 3 * 4`, la multiplicación va antes que la suma, como en matemáticas. Es la **precedencia**: `*`, `/` y `%` van antes que `+` y `-`. Y entre operadores del mismo nivel, de izquierda a derecha.

:::{tip} Predice
¿Cuánto vale cada una?
:::

```c
#include <stdio.h>

int main(void) {
    int r1 = 2 + 3 * 4;
    int r2 = (2 + 3) * 4;
    int r3 = 10 - 4 - 3;
    printf("%d %d %d\n", r1, r2, r3);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/03-expresiones-3.json","config":{"etiqueta":"precedencia","idea":"La multiplicación va antes que la suma, y entre iguales se va de izquierda a derecha. Los paréntesis mandan sobre todo.","titulo":"El orden de las operaciones"}}
```

`r1` vale 14, no 20. `r3` vale 3: primero 10 − 4 = 6, después 6 − 3. Si fuera de derecha a izquierda, 10 − (4 − 3) daría 9. Ante la duda, paréntesis: no cuestan nada y se leen mejor.

### 4 · Abreviaturas

Cambiar una variable a partir de sí misma es tan frecuente que C tiene atajos.

| Se escribe | Quiere decir |
|---|---|
| `x += 5` | `x = x + 5` (y lo mismo con `-=`, `*=`, `/=`, `%=`) |
| `x++` | suma 1 a `x`; la expresión vale lo que valía `x` **antes** |
| `++x` | suma 1 a `x`; la expresión vale lo que vale `x` **después** |

Solo y en una línea propia, `x++` y `++x` hacen lo mismo. La diferencia aparece cuando se usan dentro de otra expresión.

:::{tip} Predice
¿Qué valen `x`, `i` y `j` al final?
:::

```c
#include <stdio.h>

int main(void) {
    int x = 5;
    x += 5;
    x++;
    int i = x++;
    int j = ++x;
    printf("%d %d %d\n", x, i, j);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/03-expresiones-4.json","config":{"etiqueta":"++ y +=","idea":"x++ da el valor antiguo y después suma; ++x suma y después da el valor nuevo. En los dos casos, x acaba con uno más.","titulo":"Antes o después"}}
```

Sigue los bytes de `x`: 5, 10, 11. En la línea 7, `i` recibe el 11 y después `x` pasa a 12. En la línea 8, `x` pasa a 13 y después `j` recibe ese 13.

:::{warning} Una variable, un cambio por expresión
`x = x++` o `printf("%d %d", x++, x++)` cambian `x` dos veces en la misma expresión, y el estándar no dice en qué orden. Es comportamiento indefinido: no lo escribas nunca.
:::

### 5 · Con signo y sin signo

La regla 2 tiene una trampa. Cuando se mezclan un `int` y un `unsigned int`, el «grande» es el `unsigned int`, y el `int` se convierte en él.

:::{tip} Predice
`s` vale −1 y `u` vale 1. ¿Es `s < u`? `printf` escribirá 1 si lo es y 0 si no.
:::

```c
#include <stdio.h>

int main(void) {
    int s = -1;
    unsigned int u = 1;
    printf("%d\n", s < u);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/03-expresiones-5.json","config":{"etiqueta":"signo","idea":"Al comparar un int con un unsigned int, el int se convierte en unsigned. −1 se convierte en el mayor número sin signo.","titulo":"−1 no es menor que 1"}}
```

Escribe 0: para C, −1 **no** es menor que 1. Para comparar, `s` se convierte en `unsigned int`, y sus bytes, `ff ff ff ff`, leídos sin signo son 4 294 967 295. Es lo que vimos en el capítulo 2: mismos bytes, otro tipo.

Esta vez GCC sí avisa, en ámbar: `comparison of integer expressions of different signedness`. Un aviso no impide compilar, pero casi siempre señala un error. Léelos todos.

::::{div}
:class: afondo
### 6 · Las promociones enteras

Antes de cualquier cuenta, C hace algo más: todo lo que sea más pequeño que un `int` (un `char`, un `short`, un `bool`) se convierte en `int`. Se llama **promoción entera**, y es la razón de que con `char` casi nunca se desborde una cuenta a medias.

:::{tip} Predice
`p + q` es 300, que no cabe en un byte. ¿Qué valen `suma` y `z`?
:::

```c
#include <stdio.h>

int main(void) {
    unsigned char p = 200;
    unsigned char q = 100;
    int suma = p + q;
    unsigned char z = p + q;
    printf("%d %d %zu %zu\n", suma, z, sizeof(p + q), sizeof('A'));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/03-expresiones-6.json","config":{"etiqueta":"promoción entera","idea":"Los tipos más pequeños que int se convierten en int antes de operar. La cuenta no se desborda; lo que se pierde se pierde al guardar.","titulo":"Dos bytes que suman 300"}}
```

`suma` vale 300: `p` y `q` se han convertido en `int` antes de sumar, y en un `int` cabe 300 sin problema. `z` vale 44: la suma también ha dado 300, pero al guardarla en un byte la regla 3 se queda con 300 − 256. Compara los bytes: los de `suma` son `2c 01 00 00`, y el de `z` es `2c`, el primero de ellos. Guardar en un byte es quedarse con el byte menos importante y tirar los demás.

La terminal lo confirma con `sizeof`: `p + q` ocupa 4 bytes, no 1. Y hay una sorpresa: `sizeof('A')` también es 4. En C, una constante entre comillas simples es un `int`, no un `char`. En C++ es al revés, y `sizeof('A')` es 1.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| `(7 + 8 + 8) / 3` | 7 | 7.666666666666667 | 7 |
| La media con decimales | `(a + b + c) / 3.0` | Ya la da `/`; `//` es la división entera | `(a + b + c) as f64 / 3.0` |
| `int` y `double` en la misma cuenta | El `int` se convierte solo | Se convierte solo | Error al compilar: hay que convertir con `as` |
| −1 < 1 sin signo | 0: el −1 se convierte | `True`: no hay enteros sin signo | Error al compilar: `expected i32, found u32` |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. C convierte en silencio, a veces con un aviso. Python no tiene tipos de tamaño fijo, y la división `/` siempre da decimales. Rust no convierte nunca por su cuenta: si los tipos no coinciden, no compila.
:::

## Conexiones

- La división entera de PostgreSQL, en el [capítulo 1 del libro de SQL](https://sql.antonychanes.com/capitulos/select), es la misma trampa: `7 / 2` también da 3, y `23 / 3`, 7.
- `x += 5` y `x++` vuelven en cada bucle del capítulo 4.

## La grieta

Hasta ahora, cada programa ejecuta todas sus líneas, una detrás de otra, una sola vez. Pero un boletín de notas tiene que decidir si la media aprueba o suspende, y tiene que hacer la misma cuenta para cada alumno de la clase. ¿Cómo elige un programa qué línea ejecutar? ¿Y cómo repite? En el capítulo 4 la flecha del visualizador empieza a saltar.

## Ejercicios

1. **Cocientes y restos.** ¿Qué escribe `printf("%d %d %d\n", 17 / 5, 17 % 5, -17 / 5);`?

2. **Un medio que es cero.** `double r = 1 / 2;` ¿Cuánto vale `r`? Arréglalo de dos formas distintas.

3. **Cortar al guardar.** `int k = 2.99 * 3;` ¿Cuánto vale `k`?

4. **Precedencia.** ¿Cuánto vale `2 + 3 * 4 - 6 / 2`? Escribe los pasos.

5. **Antes o después.** `int x = 5; int y = x++ + 10;` ¿Cuánto valen `x` e `y`?

6. **El porcentaje de aprobados.** Han aprobado 17 de 23. ¿Qué escriben `printf("%d%%\n", 17 * 100 / 23);` y `printf("%d%%\n", 17 / 23 * 100);`? (`%%` escribe un `%`.) ¿Por qué no dan lo mismo?

::::{div}
:class: afondo
7. **`char` o `int`.** ¿Qué dan `sizeof(char)` y `sizeof('A')`? ¿Y en C++?

8. **Restar en sin signo.** `unsigned int u = 3; int i = -5;` ¿Qué escribe `printf("%u\n", u + i);`? ¿Y si conviertes el resultado con `(int) (u + i)`?
::::

## Solucionario

1. `3 2 -3`. 17 = 5 · 3 + 2. Con negativos, la división entera corta hacia el cero: −17 / 5 = −3,4, que se queda en −3.
2. `r` vale 0.0: `1 / 2` es una división entre enteros y da 0, antes de llegar a `r`. Se arregla con `1.0 / 2` o con `(double) 1 / 2`.
3. 8. `2.99 * 3` es un `double`, 8.97, y al guardarlo en un `int` se cortan los decimales.
4. 11. Primero `3 * 4 = 12` y `6 / 2 = 3`; después, de izquierda a derecha, `2 + 12 = 14` y `14 - 3 = 11`.
5. `x` vale 6 e `y` vale 15. `x++` da el 5 antiguo, que se suma a 10, y después `x` pasa a 6.
6. `73%` y `0%`. En la primera, `17 * 100 = 1700` y `1700 / 23 = 73` (73,9 cortado). En la segunda, `17 / 23` ya da 0, y 0 · 100 = 0. Con enteros, conviene multiplicar antes de dividir.

::::{div}
:class: afondo
7. `sizeof(char)` es 1 y `sizeof('A')` es 4: en C, `'A'` es un `int`. En C++, `'A'` es un `char`, y `sizeof('A')` es 1.
8. `4294967294`. `i` se convierte en `unsigned int` y la cuenta da la vuelta: 3 − 5 = −2, que sin signo es 2³² − 2. Con `(int) (u + i)`, esos mismos bytes se leen con signo y dan −2.
::::
