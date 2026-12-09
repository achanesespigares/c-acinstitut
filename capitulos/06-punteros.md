---
title: Direcciones y punteros
subtitle: Una variable que guarda dónde está otra
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

Le pides a un compañero que te riegue las plantas mientras estás de viaje. Puedes darle una foto de tus plantas: le servirá para saber cómo son, pero si las riega, regará la foto. O puedes darle tu dirección: calle Mayor 12, tercero segunda. Con la dirección puede ir a tu casa y regar las plantas de verdad.

En el capítulo 5, `duplica` recibía una foto: una copia del valor. Este capítulo trata de pasar direcciones.

## La pregunta

Si cada variable tiene una dirección, ¿puede un programa guardar esa dirección en otra variable? ¿Y usarla para leer o cambiar la primera variable desde otro sitio, por ejemplo desde otra función?

## La idea

Un **puntero** es una variable que guarda una dirección de memoria. Dos operadores bastan para trabajar con ellos:

- `&x` es la dirección de `x`. Se lee «la dirección de `x`».
- `*p` es lo que hay en la dirección que guarda `p`. Se lee «lo apuntado por `p`».

Un puntero también tiene tipo: `int *p` es un puntero a un `int`. El tipo dice qué hay al otro lado de la dirección, y cuántos bytes hay que leer allí.

## Construcción

### 1 · Una dirección en una variable

:::{tip} Predice
`p` guarda la dirección de `edad`. Si la línea 7 cambia `*p`, ¿qué variable cambia?
:::

```c
#include <stdio.h>

int main(void) {
    int edad = 17;
    int *p = &edad;
    printf("%d\n", *p);
    *p = 18;
    printf("%d\n", edad);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/06-punteros-1.json","config":{"etiqueta":"& y *","idea":"Un puntero es una variable cuyo valor es una dirección. Con * se llega a lo que hay en esa dirección, para leerlo o para cambiarlo.","titulo":"Una flecha en la pila"}}
```

En la línea 5, `p` recibe la dirección de `edad`, y el visualizador dibuja la flecha: `p → edad`. Fíjate en que `p` es una variable como las demás, con su sitio y sus 8 bytes: lo que guarda es un número, la dirección de `edad`, con sus bytes al revés, como cualquier entero.

En la línea 7, `*p = 18` no toca `p`: va a la dirección que guarda `p` y escribe allí un 18. Esa dirección es la de `edad`, así que cambia `edad`. Leer `*p` y leer `edad` es leer la misma memoria.

El `*` aparece con dos papeles, y conviene no confundirlos. En una declaración, `int *p`, dice que `p` es un puntero. En una expresión, `*p`, sigue la flecha.

### 2 · Una función que cambia las variables de quien la llama

Ahora se puede escribir la función que en el capítulo 5 era imposible: una que intercambie dos variables de `main`.

:::{tip} Predice
Dentro de `intercambia`, ¿dónde están `a` y `b`? ¿Y dónde están los números que cambian?
:::

```c
#include <stdio.h>

void intercambia(int *a, int *b) {
    int t = *a;
    *a = *b;
    *b = t;
}

int main(void) {
    int x = 3;
    int y = 8;
    intercambia(&x, &y);
    printf("%d %d\n", x, y);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/06-punteros-2.json","config":{"etiqueta":"paso por dirección","idea":"La función sigue recibiendo copias, pero de direcciones. Con una dirección se puede llegar a una variable que vive en el marco de otra función.","titulo":"Intercambiar dos variables"}}
```

`a` y `b` están en el marco de `intercambia`, como cualquier parámetro, y son copias. Pero son copias de **direcciones**: sus flechas salen del marco de `intercambia` y llegan a `x` y a `y`, abajo, en el marco de `main`. Las líneas 5 y 6 cambian `x` e `y` sin que `intercambia` sepa ni cómo se llaman.

C sigue pasando todo por valor, como dijo el capítulo 5. Lo que cambia es el valor que se pasa: una dirección. Es lo que hace `scanf("%d", &n)` para guardar en `n` un número que escribe el usuario: necesita saber dónde está `n`.

### 3 · Devolver más de un resultado

Una función solo puede devolver un valor con `return`. Con punteros puede dejar más resultados, cada uno en una variable de quien la llama.

:::{tip} Predice
`c` y `r` no tienen valor antes de llamar a `divide`. ¿Quién se lo da?
:::

```c
#include <stdio.h>

void divide(int a, int b, int *cociente, int *resto) {
    *cociente = a / b;
    *resto = a % b;
}

int main(void) {
    int c;
    int r;
    divide(17, 5, &c, &r);
    printf("17 = 5 · %d + %d\n", c, r);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/06-punteros-3.json","config":{"etiqueta":"varios resultados","idea":"Quien llama pone las cajas; la función, con sus direcciones, las llena.","titulo":"Cociente y resto"}}
```

`main` declara `c` y `r` sin darles valor: sus bytes son basura. `divide` recibe sus direcciones y escribe en ellas el 3 y el 2. Es un patrón que vas a ver en toda la biblioteca de C: la función recibe la dirección de donde tiene que dejar el resultado.

### 4 · `NULL`: la dirección de ninguna parte

A veces un puntero todavía no apunta a nada. Para eso está `NULL`, una dirección que nunca es la de una variable: vale 0. C23 añade además `nullptr`, con el mismo papel y un tipo propio.

:::{tip} Predice
¿Se escribe `Después`?
:::

```c
#include <stdio.h>

int main(void) {
    int *p = NULL;
    printf("Antes\n");
    printf("%d\n", *p);
    printf("Después\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/06-punteros-4.json","config":{"etiqueta":"NULL","idea":"Seguir la flecha de un puntero NULL es ir a la dirección 0, que no es de nadie. El sistema para el programa.","titulo":"Seguir una flecha que no lleva a nada"}}
```

No. `*p` intenta leer 4 bytes en la dirección 0, y esa zona de memoria no es del programa. El procesador no deja leerla, y el sistema para el programa con `SIGSEGV`, la **violación de segmento**. En una terminal verías `Segmentation fault (core dumped)`.

GCC no ha avisado: con `-Wall -Wextra` no sigue los valores de los punteros. Por eso, antes de seguir una flecha que podría ser `NULL`, se comprueba: `if (p != NULL)`. Es el error más común de C, y tiene un nombre: **desreferenciar un puntero nulo**.

::::{div}
:class: afondo
### 5 · Punteros a punteros, y cuánto ocupa una dirección

Un puntero es una variable, así que tiene dirección, y esa dirección se puede guardar en otro puntero: `int **pp` es un puntero a un puntero a `int`.

:::{tip} Predice
`**ppx = 7`: ¿qué variable cambia? ¿Cuánto ocupan `px` y `ppx`?
:::

```c
#include <stdio.h>

int main(void) {
    int x = 5;
    int *px = &x;
    int **ppx = &px;
    **ppx = 7;
    printf("%d %zu %zu\n", x, sizeof(px), sizeof(ppx));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/06-punteros-5.json","config":{"etiqueta":"puntero a puntero","idea":"Cada * sigue una flecha. Con dos, se llega al final de una cadena de dos flechas.","titulo":"Dos flechas seguidas"}}
```

`**ppx` sigue dos flechas: de `ppx` a `px`, y de `px` a `x`. Cambia `x`, que pasa a valer 7. Y los dos punteros ocupan 8 bytes, apunten a lo que apunten: en x86-64 una dirección son 64 bits. Lo que cambia con el tipo es qué hay al otro lado.

Sirve, por ejemplo, para que una función cambie **a dónde apunta** un puntero de quien la llama, igual que un `int *` sirve para cambiar un `int`. Se verá con las listas enlazadas del capítulo 11.

Una última trampa. Una función no debe devolver la dirección de una de sus variables:

```c
int *mala(void) {
    int local = 42;
    return &local;
}
```

Cuando `mala` termina, su marco desaparece, y `local` con él: la dirección apuntaría a un trozo de pila que la siguiente llamada va a reutilizar, como en el capítulo 5. GCC lo detecta y avisa: `function returns address of local variable`. Y hace algo más: con GCC 15, `mala()` devuelve `NULL` en lugar de esa dirección, para que el error salte en cuanto se use, y no más tarde y de forma misteriosa.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Intercambiar en una función | `intercambia(&x, &y)` con `int *` | No se puede: se devuelven los dos, `x, y = y, x` | `std::mem::swap(&mut x, &mut y)` |
| Ver una dirección | `printf("%p", (void *) &x)` | `id(x)`, que en CPython es la dirección del objeto | `println!("{:p}", &x)` |
| La dirección «de ninguna parte» | `NULL`, y seguirla para el programa | `None`, que no es una dirección | No existe: un `Option` que hay que mirar antes de usar |
| Devolver la dirección de una variable local | Compila con un aviso | Imposible: no hay direcciones | No compila: la referencia viviría más que la variable |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. En Python todo es una referencia a un objeto, pero no hay operador `&` ni se puede seguir una dirección a mano. Rust tiene referencias, `&x` y `&mut x`, y su compilador comprueba que nunca apunten a algo que ya no existe.
:::

## Conexiones

- En el [libro de Python](https://python.antonychanes.com), dos nombres pueden referirse a la misma lista, y cambiarla por uno cambia lo que ve el otro. Es la misma idea, sin flechas visibles.
- Un array y un puntero a su primer elemento se parecen tanto que C los confunde a propósito: capítulo 7.

## La grieta

Un puntero apunta a una variable. Pero un boletín tiene las notas de toda una clase, veinticinco números del mismo tipo, uno detrás de otro. ¿Puede un puntero recorrerlos? Si `p` apunta a la primera nota, ¿qué es `p + 1`? En C, la respuesta a esa pregunta explica qué es un array. Capítulo 7.

## Ejercicios

1. **Sumar a través de un puntero.** ¿Qué escribe este trozo?

   ```c
   int a = 1;
   int *p = &a;
   *p += 10;
   printf("%d\n", a);
   ```

2. **Incrementa.** Escribe `void incrementa(int *n)`, que sume 1 a la variable que se le pase. Úsala con una variable de `main`.

3. **Mínimo y máximo.** Escribe `void minmax(int a, int b, int *min, int *max)`. Pruébala con 9 y 4.

4. **Una función que no hace nada.** Esta función quiere poner a cero una variable de quien la llama. ¿Lo consigue? ¿Qué dice GCC? Arréglala.

   ```c
   void pon_a_cero(int *p) {
       p = 0;
   }
   ```

5. **Dos flechas, una variable.** `int x = 1; int *p = &x; int *q = &x; *p = 5;` ¿Cuánto vale `*q`?

6. **Un asterisco que engaña.** En `int* a, b;`, ¿qué tipo tiene `b`? Compruébalo con `sizeof(a)` y `sizeof(b)`.

::::{div}
:class: afondo
7. **La función `mala`.** Compila un programa que llame a la función `mala` del apartado 5 y escriba el puntero que devuelve con `printf("%p\n", (void *) mala());`. ¿Qué dice GCC? ¿Qué escribe?

8. **Cambiar a dónde apunta.** Escribe `void apunta(int **pp, int *destino)`, que haga que el puntero de quien la llama apunte a `destino`. Pruébala con un `int *p` que empieza apuntando a una variable `a` y acaba apuntando a otra `b`.
::::

## Solucionario

1. `11`. `*p` es `a`, así que `*p += 10` es `a = a + 10`.
2. `void incrementa(int *n) { *n = *n + 1; }`, y en `main`, `incrementa(&v);`. También vale `(*n)++`, con paréntesis: `*n++` sería otra cosa, avanzar el puntero, porque `++` va antes que `*`.
3. `void minmax(int a, int b, int *min, int *max) { if (a < b) { *min = a; *max = b; } else { *min = b; *max = a; } }`. Con 9 y 4 deja 4 en `min` y 9 en `max`.
4. No lo consigue: `p = 0` cambia el parámetro `p`, la copia de la dirección, y lo convierte en un puntero nulo. La variable de quien llama no se toca. GCC avisa: `parameter 'p' set but not used`. El arreglo es `*p = 0;`.
5. `5`. `p` y `q` guardan la misma dirección, la de `x`. Cambiar `*p` es cambiar `x`, y leer `*q` es leer `x`.
6. `b` es un `int`, no un puntero: `sizeof(a)` es 8 y `sizeof(b)` es 4. El `*` va con el nombre, no con el tipo. Por eso se suele escribir `int *a, b;`, o mejor, una declaración por línea.

::::{div}
:class: afondo
7. GCC avisa: `function returns address of local variable`. Al ejecutar, escribe `(nil)`, la forma en que `printf` escribe un puntero nulo: GCC 15 ha cambiado el `return &local` por un `return NULL`.
8. `void apunta(int **pp, int *destino) { *pp = destino; }`, y en `main`, `apunta(&p, &b);`. `*pp` es el puntero `p` de `main`, y se le da otra dirección. Para cambiar un `int` hace falta un `int *`; para cambiar un `int *`, un `int **`.
::::
