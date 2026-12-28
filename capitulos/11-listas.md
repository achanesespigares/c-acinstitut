---
title: Listas enlazadas
subtitle: Cada dato sabe dónde está el siguiente
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

En una gincana, nadie te da la lista de los sitios por los que vas a pasar. Te dan la primera pista, y cada pista dice dónde está la siguiente. La última dice «fin». Las pistas pueden estar repartidas por todo el barrio: lo que las ordena no es dónde están, sino lo que dice cada una.

Y añadir una prueba en medio es fácil. Cambias lo que dice una pista para que lleve a la nueva, y la nueva lleva adonde llevaba la otra. Ninguna de las demás se mueve.

## La pregunta

Un array guarda sus datos seguidos, uno detrás de otro. Para meter un dato al principio de un array de un millón, hay que correr un millón de sitios. ¿Se puede guardar una fila de datos sin que estén seguidos en la memoria?

## La idea

Cada dato va en su propio bloque del montón, un **nodo**, junto con la dirección del nodo siguiente:

```c
struct nodo {
    int valor;
    struct nodo *sig;
};
```

Un `struct` puede guardar un puntero a otro `struct` de su mismo tipo: es la pista que lleva a la siguiente. La **lista** es un puntero al primer nodo. El último nodo tiene `sig` a `NULL`: es el «fin». Y la lista vacía es un puntero a `NULL`.

## Construcción

### 1 · Tres nodos encadenados

Todos los programas del capítulo usan la misma función `nuevo`, que pide un nodo al montón y le da sus dos campos. Si `malloc` falla, `exit(1)`, de `<stdlib.h>`, termina el programa en el acto: así no hay que mirar `NULL` cada vez.

:::{tip} Predice
El primer nodo que se crea es el del 30. ¿En qué orden escribe la línea 23 los valores?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *sig;
};

struct nodo *nuevo(int valor, struct nodo *sig) {
    struct nodo *n = malloc(sizeof(struct nodo));
    if (n == NULL)
        exit(1);
    n->valor = valor;
    n->sig = sig;
    return n;
}

int main(void) {
    struct nodo *c = nuevo(30, NULL);
    struct nodo *b = nuevo(20, c);
    struct nodo *a = nuevo(10, b);
    for (struct nodo *p = a; p != NULL; p = p->sig)
        printf("%d ", p->valor);
    printf("\n");
    free(a);
    free(b);
    free(c);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/11-listas-1.json","config":{"etiqueta":"nodos","idea":"Una lista enlazada es una cadena de bloques del montón: cada uno guarda un dato y la dirección del siguiente. El último apunta a NULL.","titulo":"Tres nodos y sus flechas"}}
```

Escribe `10 20 30`. El nodo del 30 se crea primero, y es el `bloque 1`, pero el orden de la lista no lo da dónde está cada bloque: lo dan las flechas. `a` apunta al `bloque 3`, el del 10. Su `sig` lleva al `bloque 2`, el del 20, y el `sig` de ese, al `bloque 1`, el del 30, que tiene `sig` a `NULL`.

En el visualizador, cada nodo sale campo a campo, como las fichas del capítulo 9: `valor` en `+0`, 4 bytes de relleno y `sig` en `+8`. 16 bytes por nodo. La cabecera de cada bloque dice qué variables de la pila guardan su dirección: `← a`, `← b`, `← c`.

El bucle de la línea 22 es la forma de recorrer una lista: `p` empieza en el primer nodo y, en cada vuelta, salta a `p->sig`. Cuando llega a `NULL`, se acaba.

### 2 · Crecer por delante

Con una función que añade nodos, la lista se construye en un bucle.

:::{tip} Predice
`lista` empieza vacía, y cada vuelta pone un nodo nuevo delante. ¿Qué vale el primer nodo al acabar?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *sig;
};

struct nodo *nuevo(int valor, struct nodo *sig) {
    struct nodo *n = malloc(sizeof(struct nodo));
    if (n == NULL)
        exit(1);
    n->valor = valor;
    n->sig = sig;
    return n;
}

int longitud(const struct nodo *p) {
    int n = 0;
    while (p != NULL) {
        n++;
        p = p->sig;
    }
    return n;
}

void libera(struct nodo *p) {
    while (p != NULL) {
        struct nodo *sig = p->sig;
        free(p);
        p = sig;
    }
}

int main(void) {
    struct nodo *lista = NULL;
    for (int x = 1; x <= 3; x++)
        lista = nuevo(x * 10, lista);
    printf("%d nodos, el primero vale %d\n", longitud(lista), lista->valor);
    libera(lista);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/11-listas-2.json","config":{"etiqueta":"al principio","idea":"Poner un nodo delante cuesta lo mismo con 3 nodos que con un millón: un nodo nuevo que apunta al que era el primero.","titulo":"Una lista que crece por delante"}}
```

La línea 38 crea un nodo cuyo `sig` es el que hasta ahora era el primero, y lo convierte en el primero. Con 10, 20 y 30, la lista queda `30 20 10`: lo último que entra queda delante. Escribe `3 nodos, el primero vale 30`.

Poner un nodo delante no mueve ningún otro: cuesta lo mismo con 3 nodos que con un millón. El precio está en el otro lado. Para llegar al nodo número mil hay que pasar por los 999 de antes: no hay `lista[999]`. `longitud` lo hace así, contando mientras salta.

`libera` también recorre la lista, con un cuidado: guarda `p->sig` en `sig` **antes** de `free(p)`. Después del `free`, el nodo ya no es del programa, y leer su `sig` sería usar un puntero colgante, como en el capítulo 10.

### 3 · Insertar y borrar en medio

En un array, meter o sacar un dato en medio obliga a mover todos los de detrás. En una lista, basta con cambiar flechas.

:::{tip} Predice
La lista empieza siendo `10 30`. ¿Cuántas flechas cambian al meter el 20 en medio? ¿Y al sacarlo después?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *sig;
};

struct nodo *nuevo(int valor, struct nodo *sig) {
    struct nodo *n = malloc(sizeof(struct nodo));
    if (n == NULL)
        exit(1);
    n->valor = valor;
    n->sig = sig;
    return n;
}

void imprime(const struct nodo *p) {
    for (; p != NULL; p = p->sig)
        printf("%d ", p->valor);
    printf("\n");
}

void libera(struct nodo *p) {
    while (p != NULL) {
        struct nodo *sig = p->sig;
        free(p);
        p = sig;
    }
}

int main(void) {
    struct nodo *lista = nuevo(10, nuevo(30, NULL));
    lista->sig = nuevo(20, lista->sig);
    imprime(lista);
    struct nodo *borrar = lista->sig;
    lista->sig = borrar->sig;
    free(borrar);
    imprime(lista);
    libera(lista);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/11-listas-3.json","config":{"etiqueta":"insertar y borrar","idea":"Insertar un nodo es darle como siguiente el que tocaba y apuntar a él desde el anterior. Borrarlo es saltárselo y liberarlo.","titulo":"Cambiar flechas"}}
```

La línea 34 hace las dos cosas de la gincana a la vez. `nuevo(20, lista->sig)` crea un nodo que apunta adonde apuntaba el 10, al 30. Y `lista->sig = …` hace que el 10 apunte al nodo nuevo. Dos flechas, y la lista es `10 20 30`.

Para borrar el 20, la línea 36 guarda su dirección en `borrar`, la 37 hace que el 10 se lo salte y apunte al 30, y la 38 lo libera. Esta vez basta con cambiar una flecha, y ahora la lista es `10 30`. El orden importa: si la línea 38 fuera antes que la 37, `borrar->sig` se leería de un bloque ya liberado.

### 4 · La función que no cambia la lista

Poner un nodo delante parece cosa de una función de una línea.

:::{tip} Predice
`al_principio` pone el 10 delante del 20. ¿Qué escribe la línea 39?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *sig;
};

struct nodo *nuevo(int valor, struct nodo *sig) {
    struct nodo *n = malloc(sizeof(struct nodo));
    if (n == NULL)
        exit(1);
    n->valor = valor;
    n->sig = sig;
    return n;
}

void imprime(const struct nodo *p) {
    for (; p != NULL; p = p->sig)
        printf("%d ", p->valor);
    printf("\n");
}

void libera(struct nodo *p) {
    while (p != NULL) {
        struct nodo *sig = p->sig;
        free(p);
        p = sig;
    }
}

void al_principio(struct nodo *lista, int valor) {
    lista = nuevo(valor, lista);
}

int main(void) {
    struct nodo *lista = nuevo(20, NULL);
    al_principio(lista, 10);
    imprime(lista);
    libera(lista);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/11-listas-4.json","config":{"etiqueta":"copia del puntero","idea":"Una función recibe una copia del puntero a la lista. Cambiar la copia no cambia la lista de quien la llama.","titulo":"Un nodo que se pierde"}}
```

Escribe `20`. El 10 no está.

Es el error del capítulo 6, con otro disfraz. `al_principio` recibe una **copia** de `lista`: una variable suya, con la misma dirección dentro. La línea 33 crea el nodo del 10 y hace que la copia apunte a él, pero la `lista` de `main` sigue apuntando al 20. Al volver, la copia desaparece, y el nodo del 10 se queda sin nadie que sepa dónde está. El visualizador lo marca **perdido**: una fuga.

Hay dos arreglos. El que ya hemos usado: que la función devuelva la lista nueva, `lista = al_principio(lista, 10);`, como `nuevo` en el apartado 2. El otro es darle a la función la dirección de `lista`, para que pueda cambiarla. Es el apartado siguiente.

::::{div}
:class: afondo
### 5 · Un puntero al puntero

Para que una función cambie un `int` de quien la llama, recibe un `int *`. Para que cambie un `struct nodo *`, recibe un `struct nodo **`: la dirección del puntero.

:::{tip} Predice
Ahora `al_principio` recibe `&lista`. ¿Qué escribe la línea 39?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *sig;
};

struct nodo *nuevo(int valor, struct nodo *sig) {
    struct nodo *n = malloc(sizeof(struct nodo));
    if (n == NULL)
        exit(1);
    n->valor = valor;
    n->sig = sig;
    return n;
}

void imprime(const struct nodo *p) {
    for (; p != NULL; p = p->sig)
        printf("%d ", p->valor);
    printf("\n");
}

void libera(struct nodo *p) {
    while (p != NULL) {
        struct nodo *sig = p->sig;
        free(p);
        p = sig;
    }
}

void al_principio(struct nodo **lista, int valor) {
    *lista = nuevo(valor, *lista);
}

int main(void) {
    struct nodo *lista = nuevo(20, NULL);
    al_principio(&lista, 10);
    imprime(lista);
    libera(lista);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/11-listas-5.json","config":{"etiqueta":"puntero a puntero","idea":"Con la dirección del puntero, la función puede cambiar adónde apunta la lista de quien la llama.","titulo":"Cambiar la lista desde dentro"}}
```

Escribe `10 20`. `lista`, dentro de `al_principio`, apunta a la variable `lista` de `main`: su flecha cruza al marco de abajo. `*lista` es esa variable, y la línea 33 la cambia, a través de ella, para que apunte al nodo nuevo. Es el `**pp` del capítulo 6, por fin con un uso.

Con este truco, borrar un nodo tampoco necesita tratar aparte el primero: el ejercicio 7 lo hace.

### 6 · Darle la vuelta

Invertir una lista no mueve ningún nodo: le da la vuelta a cada flecha.

:::{tip} Predice
`invierte` recorre la lista con tres punteros: `previo`, `p` y `sig`. ¿Qué escribe la línea 46?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *sig;
};

struct nodo *nuevo(int valor, struct nodo *sig) {
    struct nodo *n = malloc(sizeof(struct nodo));
    if (n == NULL)
        exit(1);
    n->valor = valor;
    n->sig = sig;
    return n;
}

void imprime(const struct nodo *p) {
    for (; p != NULL; p = p->sig)
        printf("%d ", p->valor);
    printf("\n");
}

void libera(struct nodo *p) {
    while (p != NULL) {
        struct nodo *sig = p->sig;
        free(p);
        p = sig;
    }
}

struct nodo *invierte(struct nodo *p) {
    struct nodo *previo = NULL;
    while (p != NULL) {
        struct nodo *sig = p->sig;
        p->sig = previo;
        previo = p;
        p = sig;
    }
    return previo;
}

int main(void) {
    struct nodo *lista = nuevo(10, nuevo(20, nuevo(30, NULL)));
    lista = invierte(lista);
    imprime(lista);
    libera(lista);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/11-listas-6.json","config":{"etiqueta":"invertir","idea":"Invertir una lista es recorrerla y hacer que cada nodo apunte al anterior. Hace falta guardar el siguiente antes de cambiar la flecha.","titulo":"Las flechas al revés"}}
```

Escribe `30 20 10`. En cada vuelta, la línea 35 guarda adónde iba el nodo, la 36 le da la vuelta a su flecha, y las 37 y 38 avanzan los dos punteros. Mira el visualizador: los tres bloques no se mueven de sitio, solo cambian sus `sig`. Al final, `previo` apunta al que era el último, que ahora es el primero.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Una lista enlazada | A mano: un `struct` con un puntero al siguiente | No viene hecha | `LinkedList`, en la biblioteca estándar |
| La «lista» de siempre | El array del capítulo 7 | `list`: por dentro, una fila seguida que crece | `Vec`: una fila seguida que crece |
| Poner un dato delante | Un nodo nuevo y una flecha | `lista.insert(0, x)` corre todos los demás | `push_front` en `LinkedList`; `insert(0, x)` en `Vec` corre todos |
| Liberar | Nodo a nodo, guardando el siguiente | Sola | Sola |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. Ni Python ni Rust usan listas enlazadas por defecto: una fila seguida se recorre mucho más deprisa, porque el procesador lee la memoria por trozos seguidos. La lista enlazada gana cuando se insertan y se borran muchos datos en medio y ya se tiene un puntero a ese sitio.
:::

## Conexiones

- La `list` del [capítulo 22 del libro de Python](https://python.antonychanes.com/capitulos/listas-a-fondo) no es una lista enlazada: es una fila seguida de punteros que crece como el `realloc` del capítulo 10.
- Los capítulos que vienen se construyen con nodos: una pila y una cola son listas en las que solo se tocan los extremos (capítulo 12), y un árbol es un nodo con dos flechas (capítulo 13).

## La grieta

En el apartado 2, el último nodo que entra queda delante, y es el primero que se ve. ¿Para qué sirve una fila así, en la que lo último en llegar es lo primero en salir? ¿Y cómo se hace la contraria, la de la cola del supermercado, en la que el primero que llega es el primero que sale, sin recorrer la lista entera cada vez? Es el capítulo 12: pilas y colas.

## Ejercicios

1. **Sumar.** Escribe `int suma(const struct nodo *p)`, que sume los valores de una lista. Con `10 20 30`, 60.

2. **Buscar.** Escribe `struct nodo *busca(struct nodo *p, int x)`, que devuelva el primer nodo que vale `x`, o `NULL` si no hay ninguno.

3. **Al final.** Escribe `struct nodo *al_final(struct nodo *lista, int x)`, que añada un nodo al final y devuelva la lista. Cuidado con la lista vacía. Con `n` nodos, ¿cuántos saltos da antes de enganchar el nuevo?

4. **El tamaño de un nodo.** ¿Por qué `sizeof(struct nodo)` es 16, si `int` y un puntero suman 12? ¿Cuánto ocupa en total una lista de un millón de enteros, sin contar lo que gasta el montón en cada bloque? ¿Y un array?

5. **Liberar mal.** ¿Qué tiene de malo `for (struct nodo *p = lista; p != NULL; p = p->sig) free(p);`? Compílalo con `-fsanitize=address` y mira qué dice.

6. **La lista vacía.** ¿Qué escriben `imprime(NULL)` y `longitud(NULL)`? ¿Hay que tratar la lista vacía aparte?

::::{div}
:class: afondo
7. **Borrar sin casos especiales.** Escribe `void borra(struct nodo **p, int x)`, que borre el primer nodo que vale `x`, con un puntero a puntero que avanza por los `sig`. ¿Por qué no hace falta tratar aparte el primer nodo?

8. **Una lista que se muerde la cola.** Si el último nodo apunta al primero, `imprime` no acaba nunca. Escribe `int tiene_ciclo(const struct nodo *p)` con dos punteros: uno avanza un nodo por vuelta, y el otro, dos. ¿Por qué, si hay ciclo, acaban encontrándose?
::::

## Solucionario

1. `int suma(const struct nodo *p) { int s = 0; for (; p != NULL; p = p->sig) s += p->valor; return s; }`. Da 60.
2. `struct nodo *busca(struct nodo *p, int x) { for (; p != NULL; p = p->sig) if (p->valor == x) return p; return NULL; }`. Buscar en una lista es recorrerla: no hay atajos.
3. `struct nodo *al_final(struct nodo *lista, int x) { struct nodo *n = nuevo(x, NULL); if (lista == NULL) return n; struct nodo *p = lista; while (p->sig != NULL) p = p->sig; p->sig = n; return lista; }`. Con `n` nodos, `n - 1` saltos hasta el último. Para añadir al final sin recorrer, hay que guardar también un puntero al último: es la cola del capítulo 12.
4. Por el relleno del capítulo 9: el puntero necesita empezar en un múltiplo de 8, así que hay 4 bytes de relleno detrás de `valor`. Un millón de nodos son 16 000 000 bytes. Y el montón gasta más: en el visualizador, los bloques de 16 bytes salen cada 32, porque cada uno lleva delante la contabilidad del montón. Un array de un millón de `int` ocupa 4 000 000.
5. Después de `free(p)`, la parte `p = p->sig` del `for` lee el `sig` de un nodo liberado. GCC ya avisa al compilar: `pointer 'p' used after 'free'`. Al ejecutarlo, puede que funcione por casualidad, o no: glibc escribe sus propios datos dentro del bloque liberado, justo donde estaba `sig`. AddressSanitizer lo para en la primera vuelta: `heap-use-after-free`, `READ of size 8`, los 8 bytes del puntero. Hay que guardar el siguiente antes, como `libera`.
6. `imprime(NULL)` escribe una línea vacía y `longitud(NULL)` da 0. Los dos bucles miran `p != NULL` antes de entrar, así que la lista vacía no necesita un caso aparte.

::::{div}
:class: afondo
7. `void borra(struct nodo **p, int x) { while (*p != NULL && (*p)->valor != x) p = &(*p)->sig; if (*p != NULL) { struct nodo *b = *p; *p = b->sig; free(b); } }`. `p` apunta primero a la variable `lista` y después al campo `sig` de cada nodo: en los dos casos es «la flecha que lleva a este nodo», y cambiarla funciona igual para el primero que para los demás.
8. `int tiene_ciclo(const struct nodo *p) { const struct nodo *lento = p, *rapido = p; while (rapido != NULL && rapido->sig != NULL) { lento = lento->sig; rapido = rapido->sig->sig; if (lento == rapido) return 1; } return 0; }`. Sin ciclo, el rápido llega a `NULL`. Con ciclo, los dos acaban dando vueltas en él, y en cada vuelta el rápido gana un nodo al lento: la distancia entre los dos baja de uno en uno hasta 0. Es el algoritmo de la liebre y la tortuga, de Floyd.
::::
