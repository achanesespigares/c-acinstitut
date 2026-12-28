---
title: "Punteros a función: qsort y bsearch"
subtitle: Pasar una forma de comparar
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

En una carrera, los corredores se ordenan por tiempo. En un examen, por nota. En la guía telefónica, por apellido. La forma de ordenar es siempre la misma, ir colocando cada cosa en su sitio; lo que cambia es la pregunta que se hace al comparar dos: ¿quién llegó antes?, ¿quién sacó más?, ¿quién va antes en el alfabeto?

## La pregunta

El capítulo 14 contaba las palabras de un texto y las escribía en el orden de sus cubetas: `cielo`, `mar`, `el`, `sol`, `y`. Para escribirlas de la más repetida a la menos hay que ordenar los `struct` por su campo `veces`. La biblioteca de C trae una función que ordena cualquier array, `qsort`. ¿Cómo sabe `qsort` qué es «menor» en un array que no conoce?

## La idea

Se lo dices tú, pasándole una función. En C, una función también está en la memoria, en la zona del código, y tiene una dirección. Un **puntero a función** guarda esa dirección, y con él se puede llamar a la función, o pasarla a otra función.

```c
int (*f)(int) = doble;   // f apunta a una función que recibe un int y devuelve un int
int r = f(5);            // llama a doble(5)
```

Los paréntesis de `(*f)` hacen falta: `int *f(int)` declararía una función que devuelve un `int *`.

`qsort` recibe un **comparador**: una función que mira dos elementos y devuelve un número negativo si el primero va antes, positivo si va después, y 0 si da igual. Cada vez que `qsort` necesita saber cuál de dos va primero, la llama.

## Construcción

### 1 · Una función también tiene dirección

:::{tip} Predice
`f` apunta primero a `doble` y después a `triple`. ¿Qué escriben las tres líneas?
:::

```c
#include <stdio.h>

int doble(int x) {
    return 2 * x;
}

int triple(int x) {
    return 3 * x;
}

int main(void) {
    int (*f)(int) = doble;
    printf("%d\n", f(5));
    f = triple;
    printf("%d\n", f(5));
    printf("%d\n", f == triple);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/15-qsort-1.json","config":{"etiqueta":"puntero a función","idea":"Un puntero a función guarda la dirección donde empieza el código de una función. Llamar a través de él es llamar a esa función.","titulo":"La misma llamada, dos funciones"}}
```

Escribe `10`, `15` y `1`. La línea 13 escribe `f(5)` y llama a `doble`; la 15 escribe exactamente lo mismo y llama a `triple`, porque `f` ha cambiado en la línea 14. En el visualizador, `f` guarda una dirección como `0x555555555149`, en una zona de solo lectura: es el código del programa, no sus datos. Al lado, el nombre de la función a la que apunta.

El nombre de una función, sin paréntesis, es su dirección, como el nombre de un array es la dirección de su primer elemento (capítulo 7). Por eso `f = triple` no lleva `&`, y por eso `f == triple` vale 1: compara dos direcciones.

### 2 · `qsort` y su comparador

`qsort` está en `<stdlib.h>` y recibe cuatro cosas: el array, cuántos elementos tiene, cuánto mide cada uno y el comparador. No sabe de qué tipo son los elementos: para ella, el array son bytes, y cada elemento, un trozo de `sizeof(int)` bytes. Por eso el comparador recibe dos `const void *`, punteros a «algo», y es él quien los convierte en lo que de verdad son.

:::{tip} Predice
`v` empieza `{40, 10, 30, 20}`. ¿Cuántas veces crees que `qsort` llama a `compara`?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int compara(const void *a, const void *b) {
    int x = *(const int *) a;
    int y = *(const int *) b;
    if (x < y)
        return -1;
    if (x > y)
        return 1;
    return 0;
}

int main(void) {
    int v[] = {40, 10, 30, 20};
    qsort(v, 4, sizeof(int), compara);
    for (int i = 0; i < 4; i++)
        printf("%d ", v[i]);
    printf("\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/15-qsort-2.json","config":{"etiqueta":"qsort","idea":"qsort no sabe comparar tus datos. Cada vez que necesita saber cuál va antes, llama a la función que le has dado.","titulo":"Cinco preguntas para ordenar cuatro números"}}
```

Escribe `10 20 30 40`. En la línea 16, `main` le da a `qsort` el nombre `compara`, sin paréntesis: no la llama, le pasa su dirección. Quien la llama es `qsort`, desde dentro de la biblioteca de C.

En el visualizador, cada llamada aparece encima del marco de `main`, con `a` y `b` apuntando a dos casillas de `v`. Entre los dos marcos hay otros, los de `qsort`, que no se ven: son código de la biblioteca, sin información para el depurador. En este ordenador, `qsort` pregunta 5 veces: compara 40 con 10 y 30 con 20, y después junta las dos parejas, ya ordenadas, comparando 10 con 20, 40 con 20 y 40 con 30. Durante las primeras preguntas, los valores de `v` van cambiando de sitio.

Las líneas 5 y 6 convierten `a` en un `const int *` y leen el `int` al que apunta. Si `v` fuera de `double`, el comparador sería otro, pero `qsort` sería la misma.

### 3 · Ordenar por un campo

:::{tip} Predice
Las palabras del capítulo 14 se ordenan con `por_veces`: primero las que más salen y, si salen las mismas veces, por orden alfabético. ¿Qué escribe el programa?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct palabra {
    const char *texto;
    int veces;
};

int por_veces(const void *a, const void *b) {
    const struct palabra *p = a;
    const struct palabra *q = b;
    if (p->veces > q->veces)
        return -1;
    if (p->veces < q->veces)
        return 1;
    return strcmp(p->texto, q->texto);
}

int main(void) {
    struct palabra lista[] = {{"cielo", 1}, {"mar", 1}, {"el", 3}, {"sol", 1}, {"y", 2}};
    qsort(lista, 5, sizeof(struct palabra), por_veces);
    for (int i = 0; i < 5; i++)
        printf("%s %d\n", lista[i].texto, lista[i].veces);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/15-qsort-3.json","config":{"etiqueta":"por un campo","idea":"El comparador decide qué es «antes». Para ordenar structs, mira el campo que importa y, si empatan, desempata con otro.","titulo":"De la más repetida a la menos"}}
```

Escribe `el 3`, `y 2`, `cielo 1`, `mar 1` y `sol 1`. `por_veces` mira primero el campo `veces`: si el primero tiene más, devuelve −1, que quiere decir «este va antes». Es el orden contrario al de los números, porque queremos los mayores primero. Si empatan, desempata `strcmp`, que ya devuelve negativo, cero o positivo, como pide `qsort`.

Las líneas 11 y 12 no necesitan conversión explícita: en C, un `const void *` se puede asignar a cualquier otro puntero a datos `const`. Y aquí `qsort` mueve `struct` enteros de 16 bytes: cada elemento lleva su puntero al texto y su número, y los dos viajan juntos.

El desempate no sobra. El estándar de C no dice en qué orden quedan los elementos que el comparador da por iguales: si `por_veces` devolviera 0 con «cielo», «mar» y «sol», podrían salir en cualquier orden, y con otra biblioteca, en otro.

### 4 · Buscar en un array ordenado

Un array ordenado permite buscar como en el árbol del capítulo 13: mirar el del medio y descartar la mitad. Es la **búsqueda binaria**, y la biblioteca la trae hecha: `bsearch`. Recibe la clave que se busca, el array, cuántos elementos tiene, cuánto mide cada uno y el mismo tipo de comparador. Devuelve un puntero al elemento encontrado, o `NULL`.

:::{tip} Predice
`v` tiene 7 elementos, del 10 al 70. ¿A cuántos mira `bsearch` para encontrar el 60? ¿Y para saber que el 65 no está?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int compara(const void *a, const void *b) {
    int x = *(const int *) a;
    int y = *(const int *) b;
    if (x < y)
        return -1;
    if (x > y)
        return 1;
    return 0;
}

int main(void) {
    int v[] = {10, 20, 30, 40, 50, 60, 70};
    int clave = 60;
    int *p = bsearch(&clave, v, 7, sizeof(int), compara);
    if (p != NULL)
        printf("60 está en v[%td]\n", p - v);
    clave = 65;
    p = bsearch(&clave, v, 7, sizeof(int), compara);
    printf("65: %s\n", p != NULL ? "está" : "no está");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/15-qsort-4.json","config":{"etiqueta":"bsearch","idea":"bsearch mira el elemento del medio y descarta la mitad en la que no puede estar la clave. Necesita el array ordenado.","titulo":"Siete números, dos o tres preguntas"}}
```

Para el 60, `bsearch` llama a `compara` con la clave y `v[3]`, el 40: la clave es mayor, así que descarta la mitad izquierda. Después, con `v[5]`: el 60, encontrado en 2 comparaciones. La línea 19 escribe `60 está en v[5]`: restar dos punteros al mismo array da cuántos elementos hay entre ellos (capítulo 7), y `%td` es el formato de esa resta.

Para el 65 mira el 40, el 60 y el 70, y ahí no queda nada entre medias: `bsearch` devuelve `NULL` y la línea 22 escribe `65: no está`. Con `bsearch`, el primer argumento del comparador es siempre la clave, y el segundo, un elemento del array: en el visualizador, `a` apunta a `clave` y `b`, a una casilla de `v`.

`bsearch` no comprueba que el array esté ordenado. Si no lo está, el resultado no significa nada (ejercicio 6).

### 5 · Un comparador que resta

Hay un atajo que se ve mucho: en lugar de los dos `if`, devolver la resta. Si `x` es menor que `y`, `x - y` es negativo; si es mayor, positivo. Parece lo mismo, más corto.

:::{tip} Predice
`v` es `{2000000000, -2000000000, 0}`. ¿Qué escribe la línea 11?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int compara(const void *a, const void *b) {
    return *(const int *) a - *(const int *) b;
}

int main(void) {
    int v[] = {2000000000, -2000000000, 0};
    qsort(v, 3, sizeof(int), compara);
    printf("%d %d %d\n", v[0], v[1], v[2]);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/15-qsort-5.json","config":{"etiqueta":"la resta","idea":"x − y puede no caber en un int. Si desborda, el signo sale cambiado, y qsort ordena según una respuesta equivocada.","titulo":"Una resta que no cabe"}}
```

Escribe `2000000000 -2000000000 0`, sin ordenar, y sin ningún aviso. La primera pregunta, −2 000 000 000 − 0, sale bien. La segunda es 2 000 000 000 − (−2 000 000 000), que debería dar 4 000 000 000, pero el `int` más grande es 2 147 483 647: no cabe. En este ordenador la cuenta da la vuelta y `compara` devuelve −294 967 296, negativo, como si 2 000 000 000 fuera menor. `qsort` se lo cree.

Para C, que una cuenta con enteros con signo desborde es **comportamiento indefinido**: el estándar no dice qué pasa, y el compilador puede suponer que no ocurre. Con `-fsanitize=undefined`, el programa avisa al ejecutarse: `signed integer overflow: 2000000000 - -2000000000 cannot be represented in type 'int'`. La forma segura son los dos `if`, o su versión corta, `(x > y) - (x < y)`, que solo compara y nunca desborda.

::::{div}
:class: afondo
### 6 · Una tabla de funciones

Un puntero a función puede ser el campo de un `struct`, o el elemento de un array. Así, una tabla puede asociar cada símbolo con la función que lo calcula.

:::{tip} Predice
`ops` tiene tres operaciones. ¿Qué escriben las líneas 29 y 30?
:::

```c
#include <stdio.h>

int suma(int a, int b) {
    return a + b;
}

int resta(int a, int b) {
    return a - b;
}

int producto(int a, int b) {
    return a * b;
}

struct operacion {
    char simbolo;
    int (*hace)(int, int);
};

int calcula(const struct operacion ops[], int n, char simbolo, int a, int b) {
    for (int i = 0; i < n; i++)
        if (ops[i].simbolo == simbolo)
            return ops[i].hace(a, b);
    return 0;
}

int main(void) {
    const struct operacion ops[] = {{'+', suma}, {'-', resta}, {'*', producto}};
    printf("%d\n", calcula(ops, 3, '*', 6, 7));
    printf("%d\n", calcula(ops, 3, '-', 6, 7));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/15-qsort-6.json","config":{"etiqueta":"tabla de funciones","idea":"Cada fila de la tabla guarda un símbolo y la dirección de la función que lo calcula. Elegir la operación es buscar la fila; hacerla, llamar a través de su puntero.","titulo":"Un símbolo, una función"}}
```

Escribe `42` y `-1`. `calcula` recorre la tabla hasta encontrar la fila del símbolo, y en la línea 23 llama a la función de esa fila con `ops[i].hace(a, b)`. Cada fila de `ops` mide 16 bytes: el `char`, 7 de relleno y el puntero. En el visualizador, cada puntero dice a qué función apunta.

Añadir una operación es añadir una fila, sin tocar `calcula`. Los intérpretes de lenguajes hacen algo parecido para decidir qué hacer con cada instrucción. Cuando el tipo se repite mucho, un `typedef` lo hace legible: con `typedef int (*operacion)(int, int);`, el campo se declara `operacion hace;`.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Pasar una función | Un puntero a función | La función misma: es un objeto como otro | Una función o un cierre (`\|a, b\| …`) |
| Ordenar | `qsort` con un comparador de `const void *` | `sorted(lista, key=…)`: una función que da la clave de cada elemento | `v.sort_by(\|a, b\| …)`, con un cierre que devuelve un `Ordering` |
| Los empates | En cualquier orden | Se respeta el orden de antes (estable) | `sort_by`, estable; `sort_unstable_by`, no |
| Buscar en un array ordenado | `bsearch`: un puntero o `NULL` | `bisect` | `binary_search`: `Ok(i)` si está, `Err(i)` con dónde iría |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. En Python, `sorted(palabras, key=lambda p: (-p[1], p[0]))` da el mismo orden que el apartado 3, sin escribir ningún comparador: la clave de cada palabra es la pareja (−veces, texto). En Rust, buscar el 65 en el array del apartado 4 da `Err(6)`: no está, e iría en la posición 6. Ninguno de los dos tiene que convertir `void *`: saben el tipo de lo que ordenan.
:::

## Conexiones

- El `ORDER BY veces DESC, texto` del [libro de SQL](https://sql.antonychanes.com/capitulos/ordenar) es el comparador de `por_veces` escrito como una lista de columnas.
- El proyecto del capítulo 26 acaba así: contar las palabras de un libro con la tabla hash del capítulo 14, pasarlas a un array y ordenarlas con `qsort`.

## La grieta

Todos los programas hasta aquí traen sus datos dentro del código. Las palabras del capítulo 14 eran un array de literales; un libro de verdad está en un archivo, y lo que cuenta el programa debería poder guardarse en otro para la próxima vez. ¿Cómo se lee y se escribe un archivo en C, y qué hay entre el programa y el disco? Es el capítulo 16: archivos.

## Ejercicios

1. **Leer la declaración.** ¿Qué declara `int *f(int);`? ¿Y `int (*f)(int);`? ¿Cuál de las dos puede recibir `f = doble`?

2. **Aplicar a todo.** Escribe `void aplica(int v[], int n, int (*f)(int))`, que cambie cada elemento por `f` de él. Pruébala con `doble` sobre `{1, 2, 3}`.

3. **De mayor a menor.** Cambia `compara` del apartado 2 para que `qsort` ordene de mayor a menor. Escríbelo también con la forma corta.

4. **Ordenar palabras.** Ordena alfabéticamente `const char *palabras[] = {"sol", "mar", "el", "cielo", "y"}` con `qsort`. ¿Qué recibe el comparador: un `char *` o otra cosa?

5. **Cuántas preguntas.** ¿Cuántas comparaciones hace, como mucho, una búsqueda binaria en un array ordenado de 1000 elementos?

6. **Sin ordenar.** Busca el 40 con `bsearch` en `{40, 10, 30, 20}`, sin ordenarlo antes. ¿Qué devuelve? ¿Por qué?

::::{div}
:class: afondo
7. **Una calculadora más.** Añade a la tabla del apartado 6 la división entera, con el símbolo `/`. ¿Qué tienes que tocar de `calcula`? ¿Qué pasa con `calcula(ops, 4, '/', 7, 0)`?

8. **Buscar por el texto.** Con `struct palabra lista[]` ordenado alfabéticamente, escribe un comparador para `bsearch` cuya clave sea un `const char *`, no un `struct palabra`, y busca «mar».
::::

## Solucionario

1. `int *f(int);` declara una función que recibe un `int` y devuelve un `int *`: no es una variable, no se le puede asignar nada, y GCC rechaza `int *f(int) = doble;` con `function 'f' is initialized like a variable`. `int (*f)(int);` declara un puntero a función, y es el que admite `f = doble`.
2. `void aplica(int v[], int n, int (*f)(int)) { for (int i = 0; i < n; i++) v[i] = f(v[i]); }`. Con `doble`, `{1, 2, 3}` queda `{2, 4, 6}`.
3. Basta con cambiar los dos `return`: `if (x < y) return 1; if (x > y) return -1; return 0;`. En corto, `return (x < y) - (x > y);`. Sale `40 30 20 10`.
4. Cada elemento del array es un `const char *`, así que el comparador recibe punteros a ellos: `const char *const *`. `int alfabetico(const void *a, const void *b) { return strcmp(*(const char *const *) a, *(const char *const *) b); }`, con `qsort(palabras, 5, sizeof(palabras[0]), alfabetico)`. Sale `cielo el mar sol y`. Pasar `strcmp` directamente compararía las direcciones como si fueran texto.
5. 10: cada pregunta deja la mitad, y 2¹⁰ = 1024 es la primera potencia de 2 mayor que 1000. Contando las llamadas al comparador al buscar los 1000 elementos y uno que no está, ninguna búsqueda pasa de 10.
6. `NULL`, aunque el 40 está. `bsearch` mira primero el del medio, el 30: como 40 es mayor, descarta la mitad izquierda, que es donde está el 40. Después mira el 20, que tampoco, y se acaba. Con el array desordenado, el estándar dice que el comportamiento es indefinido: aquí sale `NULL`, pero no se puede contar con nada.

::::{div}
:class: afondo
7. Una función `int cociente(int a, int b) { return a / b; }` y una fila más, `{'/', cociente}`: `calcula` no cambia, solo su `n`. `calcula(ops, 4, '/', 7, 2)` da 3. Con 0, la división entera por cero termina el programa con `SIGFPE`, como en el capítulo 4: conviene que `cociente` lo compruebe antes.
8. `int por_texto(const void *clave, const void *elemento) { return strcmp((const char *) clave, ((const struct palabra *) elemento)->texto); }`, con `bsearch("mar", lista, 5, sizeof(struct palabra), por_texto)`. Funciona porque `bsearch` siempre pasa la clave como primer argumento: los dos argumentos pueden ser de tipos distintos. La solución completa está en [`comprobaciones/15-qsort-h.c`](https://github.com/achanesespigares/c-acinstitut/blob/main/comprobaciones/15-qsort-h.c).
::::
