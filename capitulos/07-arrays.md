---
title: Arrays y aritmética de punteros
subtitle: Muchos valores, uno detrás de otro
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

En un hotel, las habitaciones de la tercera planta van de la 301 a la 330. Si sabes dónde está la 301, sabes dónde está la 307: seis puertas más allá. Nadie necesita un plano con las treinta habitaciones. Basta con saber dónde empieza el pasillo y que todas las habitaciones miden lo mismo.

## La pregunta

¿Cómo guarda un programa muchos valores del mismo tipo, como las notas de una clase? ¿Y qué tiene que ver eso con los punteros del capítulo 6?

## La idea

Un **array** es una fila de variables del mismo tipo, seguidas en la memoria, sin huecos entre ellas:

```c
int notas[5] = {7, 8, 8, 6, 9};
```

Reserva sitio para 5 `int`, 20 bytes seguidos. Cada elemento se alcanza por su **índice**, que empieza en 0: `notas[0]` es el 7 y `notas[4]` es el 9.

Y como los elementos están seguidos y miden lo mismo, la dirección de cualquiera se calcula a partir del primero. Es la **aritmética de punteros**: si `p` apunta a un `int`, `p + 1` apunta al `int` siguiente, 4 bytes más allá. Por eso, en C, `notas[i]` es exactamente lo mismo que `*(notas + i)`.

## Construcción

### 1 · Las notas de una clase

:::{tip} Predice
¿A qué distancia está cada nota de la siguiente? ¿Cuántas veces da vueltas el bucle?
:::

```c
#include <stdio.h>

int main(void) {
    int notas[5] = {7, 8, 8, 6, 9};
    int suma = 0;
    for (int i = 0; i < 5; i++)
        suma += notas[i];
    printf("Media: %.1f\n", (double) suma / 5);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/07-arrays-1.json","config":{"etiqueta":"array","idea":"Un array son varias variables del mismo tipo seguidas en la memoria. El índice dice cuál, y empieza en 0.","titulo":"Cinco notas en fila"}}
```

En la memoria, `notas` es una sola variable de 20 bytes, y el visualizador la abre en sus cinco elementos. Mira sus direcciones: cada una está 4 bytes después de la anterior, lo que ocupa un `int`. El bucle recorre los índices del 0 al 4 y suma 38. La media es 7.6.

El índice va del 0 al 4, no del 1 al 5. En un array de `n` elementos, el último es el `n - 1`. Por eso la condición del bucle es `i < 5` y no `i <= 5`: el apartado 4 enseña qué pasa si te pasas.

### 2 · `a[i]` es `*(a + i)`

Un puntero puede apuntar a un elemento de un array, y moverse por él.

:::{tip} Predice
¿Qué escriben las líneas 6, 7 y 9?
:::

```c
#include <stdio.h>

int main(void) {
    int a[3] = {10, 20, 30};
    int *p = a;
    printf("%d\n", *(p + 1));
    printf("%d\n", p[2]);
    p++;
    printf("%d\n", *p);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/07-arrays-2.json","config":{"etiqueta":"aritmética de punteros","idea":"Sumar 1 a un puntero lo lleva al elemento siguiente: avanza tantos bytes como ocupa lo que apunta.","titulo":"Un puntero que recorre un array"}}
```

En la línea 5, `int *p = a` no lleva `&`. El nombre de un array, usado en una expresión, se convierte en la dirección de su primer elemento: `p` apunta a `a[0]`.

`*(p + 1)` es 20 y `p[2]` es 30. Mira la dirección de `p` antes y después de `p++`: no ha aumentado en 1, sino en 4, y ahora la flecha apunta a `a[1]`. C multiplica el 1 por el tamaño de lo que apunta el puntero. Con un `double *`, `p + 1` avanzaría 8 bytes.

Los corchetes son solo otra forma de escribirlo: `p[2]` es `*(p + 2)`, y `a[i]` es `*(a + i)`.

### 3 · Un array no cabe en un parámetro

:::{tip} Predice
`sizeof(notas)` en `main` da 20. ¿Y `sizeof(v)` dentro de `suma`?
:::

```c
#include <stdio.h>

int suma(int v[], int n) {
    printf("%zu\n", sizeof(v));
    int s = 0;
    for (int i = 0; i < n; i++)
        s += v[i];
    return s;
}

int main(void) {
    int notas[5] = {7, 8, 8, 6, 9};
    printf("%zu\n", sizeof(notas));
    printf("%d\n", suma(notas, 5));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/07-arrays-3.json","config":{"etiqueta":"array y función","idea":"Al llamar a una función, un array no se copia: se le pasa la dirección de su primer elemento. Dentro, el parámetro es un puntero.","titulo":"Lo que recibe una función"}}
```

Dentro de `suma`, `sizeof(v)` da 8: lo que ocupa un puntero. Aunque el parámetro se escriba `int v[]`, para C es `int *v`. Al llamar a `suma(notas, 5)`, el array no se copia entero: se pasa la dirección de `notas[0]`, y la flecha de `v` sale del marco de `suma` y llega al marco de `main`.

Por eso la función no tiene forma de saber cuántos elementos tiene el array, y hay que pasárselo aparte: es el `n`. GCC lo sabe, y avisa en ámbar: `'sizeof' on array function parameter 'v' will return size of 'int *'`.

Y por eso una función puede cambiar los elementos de un array de quien la llama, sin `&` y sin `*`: tiene su dirección.

### 4 · Salirse del array

C no comprueba los índices. Escribir en `a[3]` en un array de 3 elementos no da ningún error: escribe donde estaría `a[3]` si existiera. ¿Y qué hay ahí?

:::{tip} Predice
¿Se escribe `Fin`?
:::

```c
#include <stdio.h>

int main(void) {
    int secreto = 42;
    int a[3] = {1, 2, 3};
    a[3] = 0;
    printf("%d %d\n", secreto, a[0]);
    printf("Fin\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/07-arrays-4.json","config":{"etiqueta":"fuera de rango","idea":"C no comprueba que el índice esté dentro del array. Escribir fuera pisa lo que haya al lado, y aquí lo que hay es una trampa que pone GCC.","titulo":"Un elemento de más"}}
```

Sí, y antes `42 1`: `secreto` sigue valiendo 42, porque está **antes** que `a` en la memoria, no después, y la escritura no le llega. El programa sigue tan tranquilo hasta el final de `main`, y ahí se para con `SIGABRT`. En una terminal verías:

```text
*** stack smashing detected ***: terminated
Aborted (core dumped)
```

Justo detrás de las variables de `main`, GCC ha puesto un **canario**: un número al azar que el programa guarda al entrar en la función y comprueba al salir. `a[3]` ha caído encima y lo ha cambiado. Al volver, el programa ve que el canario no es el mismo, entiende que alguien ha escrito donde no debía y se aborta a sí mismo. Es la protección de la pila (`-fstack-protector-strong`), que el GCC de Ubuntu activa siempre. Como los canarios de las minas, no impide el accidente: avisa de que ha pasado.

No cuentes con ella. Si el array hubiera estado en otro sitio, `a[3]` habría pisado otra variable sin que nada avisara. Salirse de un array es **comportamiento indefinido**, y es el origen de muchos de los fallos de seguridad más graves de la historia del software: un *buffer overflow*.

::::{div}
:class: afondo
### 5 · Encontrarlo antes de que pase

GCC tiene una herramienta que vigila cada acceso a la memoria: **AddressSanitizer**. Se activa al compilar con `-fsanitize=address`, y el programa del apartado 4 se para en la línea exacta del error:

```text
ERROR: AddressSanitizer: stack-buffer-overflow
WRITE of size 4 …
    #0 … in main programa.c:6
  This frame has 1 object(s):
    [32, 44) 'a' (line 5) <== Memory access at offset 44 overflows this variable
```

Dice qué ha pasado (una escritura de 4 bytes), dónde (la línea 6) y contra qué variable: `a` ocupa los bytes del 32 al 43 del marco, y el acceso cae en el 44, justo detrás. AddressSanitizer pone zonas prohibidas alrededor de cada variable y comprueba cada lectura y cada escritura. El programa va más lento, unas dos veces, así que se usa mientras se prueba, no en el programa final. Vuelve en el capítulo 23.

Una curiosidad para terminar: como `a[i]` es `*(a + i)`, y la suma no depende del orden, `i[a]` es `*(i + a)`, que es lo mismo. `2[notas]` compila y vale `notas[2]`. No lo escribas nunca, pero ya sabes por qué funciona.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Cinco notas | `int notas[5] = {7, 8, 8, 6, 9};` | `notas = [7, 8, 8, 6, 9]` | `let notas = [7, 8, 8, 6, 9];` |
| ¿Sabe cuántos elementos tiene? | No, al pasarlo a una función | Sí: `len(notas)` | Sí: `notas.len()` |
| `notas[5]`, uno de más | Comportamiento indefinido | `IndexError: list index out of range` | No compila: `index out of bounds`. Si el índice solo se conoce al ejecutar, el programa se para con ese mensaje |
| ¿Todos del mismo tipo? | Sí, y seguidos en la memoria | No: una lista guarda referencias a objetos | Sí, y seguidos en la memoria |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. Rust guarda los arrays igual que C, pero comprueba cada índice. Python ni siquiera guarda los números seguidos: su lista es una fila de referencias, cada una a un objeto en otra parte.
:::

## Conexiones

- Los vectores de los libros de [R](https://r.antonychanes.com) y [MATLAB](https://matlab.antonychanes.com) empiezan en 1, no en 0. En C, el índice es una distancia desde el principio: el primer elemento está a distancia 0.
- Un texto en C es un array de `char`. Con un detalle que lo cambia todo: el capítulo 8.

## La grieta

Si un texto es un array de `char`, y una función que recibe un array no sabe cuántos elementos tiene, ¿cómo sabe `printf("%s", nombre)` dónde se acaba el nombre? Nadie le pasa la longitud. La respuesta es un byte que vale cero, al final de cada texto. Capítulo 8.

## Ejercicios

1. **El mayor.** Escribe un bucle que encuentre la nota más alta de `int notas[5] = {7, 8, 8, 6, 9};`.

2. **Al revés.** Escribe las notas del último al primero.

3. **¿Cuántos elementos?** `double precios[] = {1.5, 2.25, 0.8, 3.0};` no dice el tamaño: C lo cuenta. ¿Cuánto valen `sizeof(precios)` y `sizeof(precios) / sizeof(precios[0])`?

4. **Punteros que avanzan.** `int a[4] = {5, 10, 15, 20}; int *p = a + 3;` ¿Cuánto valen `*p`, `*(p - 2)` y `p - a`?

5. **Una función que cambia un array.** Escribe `void dobla(int v[], int n)`, que multiplique por 2 cada elemento. Úsala con `{1, 2, 3}` desde `main`. ¿Hacen falta `&` o `*`?

6. **Sin inicializar.** ¿Cuánto vale cada elemento de `int a[5] = {1, 2};`? ¿Y de `int b[5] = {0};`?

::::{div}
:class: afondo
7. **AddressSanitizer.** Compila el programa del apartado 4 con `gcc -fsanitize=address -g programa.c` y ejecútalo. ¿En qué línea dice que está el error?

8. **La distancia entre dos punteros.** En `double d[10];`, ¿cuánto vale `&d[7] - &d[2]`? ¿Y cuántos bytes hay entre esas dos direcciones?
::::

## Solucionario

1. `int max = notas[0]; for (int i = 1; i < 5; i++) if (notas[i] > max) max = notas[i];` deja 9 en `max`. Empezar con el primer elemento, y no con 0, hace que funcione también con notas negativas.
2. `for (int i = 4; i >= 0; i--) printf("%d ", notas[i]);` escribe `9 6 8 8 7`.
3. `sizeof(precios)` es 32, cuatro `double` de 8 bytes, y `sizeof(precios) / sizeof(precios[0])` es 4: es la forma de contar los elementos de un array. Solo funciona donde el array se declara, no dentro de una función que lo recibe.
4. `*p` es 20, `*(p - 2)` es 10 y `p - a` es 3. Restar dos punteros al mismo array da la distancia en elementos, no en bytes.
5. `void dobla(int v[], int n) { for (int i = 0; i < n; i++) v[i] *= 2; }`, y en `main`, `dobla(a, 3);`. No hacen falta `&` ni `*`: el nombre del array ya es la dirección de su primer elemento. El array queda `{2, 4, 6}`.
6. `a` vale `{1, 2, 0, 0, 0}`: si se dan menos valores que elementos, el resto se rellena con ceros. Por eso `int b[5] = {0};` es la forma de poner un array entero a cero.

::::{div}
:class: afondo
7. En la línea 6, `a[3] = 0;`: `stack-buffer-overflow`, `WRITE of size 4`, y la variable desbordada es `a`. El programa se para en ese momento, antes de llegar al `printf`.
8. `&d[7] - &d[2]` vale 5, en elementos. Entre las dos direcciones hay 5 · 8 = 40 bytes.
::::
