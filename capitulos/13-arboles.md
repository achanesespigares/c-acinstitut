---
title: Árboles binarios
subtitle: Dos flechas por nodo
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

En el juego de adivinar un número del 1 al 100, quien pregunta bien no dice «¿es el 1?, ¿es el 2?». Dice «¿es mayor que 50?». Con cada respuesta descarta la mitad de los números que quedan, y en siete preguntas como mucho lo tiene.

Las preguntas forman un camino que se bifurca: si es mayor, por un lado; si es menor, por el otro. Cada pregunta lleva a otras dos.

## La pregunta

Buscar en una lista enlazada es recorrerla: con un millón de nodos, hasta un millón de saltos. ¿Se pueden enlazar los datos de forma que cada paso descarte la mitad, como en el juego?

## La idea

Un **árbol binario** es una estructura de nodos en la que cada nodo tiene dos flechas: a su hijo de la **izquierda** y a su hijo de la **derecha**. El primero es la **raíz**, y los nodos sin hijos son las **hojas**.

```c
struct arbol {
    int valor;
    struct arbol *izq;
    struct arbol *der;
};
```

En un **árbol binario de búsqueda**, todo lo que cuelga a la izquierda de un nodo es menor que él, y todo lo que cuelga a la derecha, mayor o igual. Así, para buscar, cada nodo hace la pregunta del juego: ¿menor o mayor?

## Construcción

### 1 · Plantar un árbol

Todos los programas del capítulo empiezan igual: el `struct`, la función que inserta y la que libera. Las dos son **recursivas**, como el factorial del capítulo 5: se llaman a sí mismas, con un hijo cada vez.

:::{tip} Predice
Se insertan 50, 30, 70, 20 y 40, en ese orden. ¿Dónde queda el 40? ¿Qué escribe la línea 40?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct arbol {
    int valor;
    struct arbol *izq;
    struct arbol *der;
};

struct arbol *inserta(struct arbol *a, int valor) {
    if (a == NULL) {
        struct arbol *n = malloc(sizeof(struct arbol));
        if (n == NULL)
            exit(1);
        n->valor = valor;
        n->izq = NULL;
        n->der = NULL;
        return n;
    }
    if (valor < a->valor)
        a->izq = inserta(a->izq, valor);
    else
        a->der = inserta(a->der, valor);
    return a;
}

void libera(struct arbol *a) {
    if (a == NULL)
        return;
    libera(a->izq);
    libera(a->der);
    free(a);
}

int main(void) {
    int valores[] = {50, 30, 70, 20, 40};
    struct arbol *raiz = NULL;
    for (int i = 0; i < 5; i++)
        raiz = inserta(raiz, valores[i]);
    printf("%d %d %d\n", raiz->valor, raiz->izq->valor, raiz->der->valor);
    libera(raiz);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/13-arboles-1.json","config":{"etiqueta":"insertar","idea":"Para insertar, se baja desde la raíz: a la izquierda si el valor es menor, a la derecha si no, hasta encontrar un hueco.","titulo":"Cinco valores, un árbol"}}
```

El 50 llega a un árbol vacío y se convierte en la raíz. El 30 es menor que 50: baja a la izquierda, encuentra `NULL` y se queda ahí. El 70, a la derecha. El 20: menor que 50, menor que 30, a la izquierda del 30. El 40: menor que 50 pero mayor que 30, a la derecha del 30. La línea 40 escribe `50 30 70`: la raíz y sus dos hijos.

Mira la pila del visualizador mientras se inserta el 40: hay tres marcos de `inserta` uno encima de otro, uno por nivel del árbol. El de arriba recibe `NULL`, crea el nodo y lo devuelve. Al volver, cada marco de abajo guarda lo que le devuelve el de arriba en su `izq` o su `der` (líneas 21 y 23) y se devuelve a sí mismo. Solo cambia de verdad el `der` del 30; los demás vuelven a guardar la flecha que ya tenían.

Cada nodo mide 24 bytes: el `int`, 4 de relleno y dos punteros. En el montón, cada uno lleva sus dos flechas, o `NULL` si no tiene ese hijo.

`libera` tiene que liberar los hijos **antes** que el padre: si liberara primero el padre, ya no podría leer sus `izq` y `der`. Por eso el `free` va al final, en la línea 32.

### 2 · Buscar descartando la mitad

:::{tip} Predice
El árbol tiene 7 nodos. ¿Cuántos mira `busca` para encontrar el 60? ¿Y para saber que el 65 no está?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct arbol {
    int valor;
    struct arbol *izq;
    struct arbol *der;
};

struct arbol *inserta(struct arbol *a, int valor) {
    if (a == NULL) {
        struct arbol *n = malloc(sizeof(struct arbol));
        if (n == NULL)
            exit(1);
        n->valor = valor;
        n->izq = NULL;
        n->der = NULL;
        return n;
    }
    if (valor < a->valor)
        a->izq = inserta(a->izq, valor);
    else
        a->der = inserta(a->der, valor);
    return a;
}

void libera(struct arbol *a) {
    if (a == NULL)
        return;
    libera(a->izq);
    libera(a->der);
    free(a);
}

int busca(const struct arbol *a, int x) {
    int pasos = 0;
    while (a != NULL) {
        pasos++;
        if (x == a->valor)
            return pasos;
        a = x < a->valor ? a->izq : a->der;
    }
    return 0;
}

int main(void) {
    int valores[] = {50, 30, 70, 20, 40, 60, 80};
    struct arbol *raiz = NULL;
    for (int i = 0; i < 7; i++)
        raiz = inserta(raiz, valores[i]);
    printf("60: %d pasos\n", busca(raiz, 60));
    printf("65: %d pasos\n", busca(raiz, 65));
    libera(raiz);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/13-arboles-2.json","config":{"etiqueta":"buscar","idea":"Cada nodo deja fuera la mitad del árbol que no puede tener el valor buscado. La búsqueda baja por un solo camino.","titulo":"Siete nodos, tres preguntas"}}
```

Para el 60, `a` empieza en la raíz, el 50: 60 es mayor, a la derecha. El 70: 60 es menor, a la izquierda. El 60: encontrado, en 3 pasos. Para el 65 mira los mismos tres nodos y, como 65 es mayor que 60, sigue por la derecha del 60, que es `NULL`. No está: la línea 52 escribe `0 pasos`, porque `busca` devuelve 0 cuando no lo encuentra.

Una búsqueda baja por un solo camino, de la raíz a una hoja como mucho. En un árbol así de **equilibrado**, con todos los niveles llenos, cada nivel dobla los nodos: 1, 2, 4, 8… Con 20 niveles caben un millón, así que encontrar cualquiera cuesta, como mucho, 20 pasos. Una lista necesitaría hasta un millón.

### 3 · Recorrer en orden

Para visitar todos los nodos de un árbol hay que decidir en qué orden. El recorrido **en orden** visita primero todo lo de la izquierda, después el nodo y después todo lo de la derecha.

:::{tip} Predice
Se insertan 40, 20, 60, 10 y 30. ¿Qué escribe `en_orden`?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct arbol {
    int valor;
    struct arbol *izq;
    struct arbol *der;
};

struct arbol *inserta(struct arbol *a, int valor) {
    if (a == NULL) {
        struct arbol *n = malloc(sizeof(struct arbol));
        if (n == NULL)
            exit(1);
        n->valor = valor;
        n->izq = NULL;
        n->der = NULL;
        return n;
    }
    if (valor < a->valor)
        a->izq = inserta(a->izq, valor);
    else
        a->der = inserta(a->der, valor);
    return a;
}

void libera(struct arbol *a) {
    if (a == NULL)
        return;
    libera(a->izq);
    libera(a->der);
    free(a);
}

void en_orden(const struct arbol *a) {
    if (a == NULL)
        return;
    en_orden(a->izq);
    printf("%d ", a->valor);
    en_orden(a->der);
}

int main(void) {
    int valores[] = {40, 20, 60, 10, 30};
    struct arbol *raiz = NULL;
    for (int i = 0; i < 5; i++)
        raiz = inserta(raiz, valores[i]);
    en_orden(raiz);
    printf("\n");
    libera(raiz);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/13-arboles-3.json","config":{"etiqueta":"en orden","idea":"Izquierda, nodo, derecha: en un árbol de búsqueda, este recorrido visita los valores de menor a mayor.","titulo":"Un árbol que sale ordenado"}}
```

Escribe `10 20 30 40 60`, ordenados, aunque se insertaron mezclados. Es la regla del árbol de búsqueda: todo lo de la izquierda de un nodo es menor que él, así que sale antes, y todo lo de la derecha, después.

`en_orden` baja por la izquierda hasta el 10, que no tiene hijos: lo escribe y vuelve al 20, que se escribe a sí mismo y baja a su derecha, el 30. Y así sube y baja. La pila del visualizador va creciendo y encogiendo con la forma del árbol: nunca tiene más marcos de `en_orden` que niveles hay, más uno por el `NULL` de las hojas.

Cambiando el orden de las tres líneas salen los otros dos recorridos: el nodo antes que sus hijos (**preorden**) o después (**postorden**). `libera` es un postorden.

### 4 · Un árbol que es una lista

La forma del árbol depende del orden en que llegan los valores.

:::{tip} Predice
`bien` y `mal` reciben los mismos cinco números, 10, 20, 30, 40 y 50, en distinto orden. `mal` los recibe ya ordenados. ¿Cuál es la **altura** de cada uno, el número de niveles?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct arbol {
    int valor;
    struct arbol *izq;
    struct arbol *der;
};

struct arbol *inserta(struct arbol *a, int valor) {
    if (a == NULL) {
        struct arbol *n = malloc(sizeof(struct arbol));
        if (n == NULL)
            exit(1);
        n->valor = valor;
        n->izq = NULL;
        n->der = NULL;
        return n;
    }
    if (valor < a->valor)
        a->izq = inserta(a->izq, valor);
    else
        a->der = inserta(a->der, valor);
    return a;
}

void libera(struct arbol *a) {
    if (a == NULL)
        return;
    libera(a->izq);
    libera(a->der);
    free(a);
}

int altura(const struct arbol *a) {
    if (a == NULL)
        return 0;
    int i = altura(a->izq), d = altura(a->der);
    return 1 + (i > d ? i : d);
}

int main(void) {
    struct arbol *bien = NULL, *mal = NULL;
    int mezclados[] = {30, 20, 40, 10, 50};
    for (int i = 0; i < 5; i++) {
        bien = inserta(bien, mezclados[i]);
        mal = inserta(mal, (i + 1) * 10);
    }
    printf("%d %d\n", altura(bien), altura(mal));
    libera(bien);
    libera(mal);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/13-arboles-4.json","config":{"etiqueta":"degenerado","idea":"Si los valores llegan ordenados, cada uno va a la derecha del anterior: el árbol se convierte en una lista, y buscar vuelve a ser recorrerla.","titulo":"Cinco niveles para cinco nodos"}}
```

Escribe `3 5`. En `bien`, el 30 es la raíz, con el 20 y el 40 debajo, y el 10 y el 50 en el tercer nivel. En `mal`, cada número es mayor que todos los anteriores, así que siempre va a la derecha del último: 10, 20, 30, 40, 50, una fila. En el visualizador, los nodos de `mal` tienen todos `izq` a `NULL` y su `der` lleva al siguiente. Es una lista enlazada con una flecha de más que nunca se usa.

Es un árbol **degenerado**, y buscar en él cuesta tanto como en una lista. Y datos que llegan ordenados son muy normales: fechas, números de matrícula. Por eso los árboles de verdad se **reequilibran** solos al insertar: unos giran algunos nodos y otros, como los de las bases de datos, guardan varios valores en cada nodo y lo parten cuando se llena, para que ninguna rama se alargue demasiado.

### 5 · Mirar antes de entrar

:::{tip} Predice
`esta` busca un valor y devuelve 1 si está y 0 si no. Con el 30 funciona. ¿Y con el 40, que no está?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct arbol {
    int valor;
    struct arbol *izq;
    struct arbol *der;
};

struct arbol *inserta(struct arbol *a, int valor) {
    if (a == NULL) {
        struct arbol *n = malloc(sizeof(struct arbol));
        if (n == NULL)
            exit(1);
        n->valor = valor;
        n->izq = NULL;
        n->der = NULL;
        return n;
    }
    if (valor < a->valor)
        a->izq = inserta(a->izq, valor);
    else
        a->der = inserta(a->der, valor);
    return a;
}

void libera(struct arbol *a) {
    if (a == NULL)
        return;
    libera(a->izq);
    libera(a->der);
    free(a);
}

int esta(const struct arbol *a, int x) {
    while (a->valor != x && a != NULL)
        a = x < a->valor ? a->izq : a->der;
    return a != NULL;
}

int main(void) {
    struct arbol *raiz = inserta(inserta(NULL, 50), 30);
    printf("%d\n", esta(raiz, 30));
    printf("%d\n", esta(raiz, 40));
    libera(raiz);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/13-arboles-5.json","config":{"etiqueta":"orden del &&","idea":"&& comprueba de izquierda a derecha y para en cuanto algo falla. Si lee a->valor antes de mirar si a es NULL, llega tarde.","titulo":"Preguntar en el orden equivocado"}}
```

Con el 40, `a` baja del 50 al 30, y del 30 a su derecha, que es `NULL`. La condición de la línea 36 vuelve a mirarse, y lo primero que hace es leer `a->valor`: el valor de un nodo en la dirección 0. `SIGSEGV`.

La comprobación `a != NULL` está, pero llega tarde. `&&` mira sus condiciones de izquierda a derecha y para en cuanto una es falsa: es el cortocircuito del capítulo 4. Escrita al revés, `a != NULL && a->valor != x`, si `a` es `NULL` la primera ya es falsa y `a->valor` no se llega a leer. Con punteros, primero se mira que no sea `NULL`, y después se entra.

::::{div}
:class: afondo
### 6 · Por niveles, con una cola

El recorrido en orden baja por una rama hasta el fondo antes de pasar a la siguiente: es un recorrido **en profundidad**, y la pila que lo guía es la de las llamadas. Para recorrer el árbol **por niveles**, la raíz, después sus hijos, después sus nietos, hace falta una cola como la del capítulo 12.

:::{tip} Predice
¿En qué orden escribe `por_niveles` los seis valores?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct arbol {
    int valor;
    struct arbol *izq;
    struct arbol *der;
};

struct arbol *inserta(struct arbol *a, int valor) {
    if (a == NULL) {
        struct arbol *n = malloc(sizeof(struct arbol));
        if (n == NULL)
            exit(1);
        n->valor = valor;
        n->izq = NULL;
        n->der = NULL;
        return n;
    }
    if (valor < a->valor)
        a->izq = inserta(a->izq, valor);
    else
        a->der = inserta(a->der, valor);
    return a;
}

void libera(struct arbol *a) {
    if (a == NULL)
        return;
    libera(a->izq);
    libera(a->der);
    free(a);
}

void por_niveles(const struct arbol *raiz, const struct arbol *cola[]) {
    int primero = 0, ultimo = 0;
    if (raiz != NULL)
        cola[ultimo++] = raiz;
    while (primero < ultimo) {
        const struct arbol *a = cola[primero++];
        printf("%d ", a->valor);
        if (a->izq != NULL)
            cola[ultimo++] = a->izq;
        if (a->der != NULL)
            cola[ultimo++] = a->der;
    }
    printf("\n");
}

int main(void) {
    int valores[] = {50, 30, 70, 20, 40, 60};
    const struct arbol *cola[8] = {NULL};
    struct arbol *raiz = NULL;
    for (int i = 0; i < 6; i++)
        raiz = inserta(raiz, valores[i]);
    por_niveles(raiz, cola);
    libera(raiz);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/13-arboles-6.json","config":{"etiqueta":"por niveles","idea":"Una cola de nodos pendientes: se saca uno, se visita y se ponen sus hijos al final. Así se acaba cada nivel antes de empezar el siguiente.","titulo":"Nivel a nivel"}}
```

Escribe `50 30 70 20 40 60`. La cola es un array de punteros a nodos que vive en `main` y se le pasa a `por_niveles`, como cualquier array del capítulo 7: en el visualizador, cada casilla tiene una flecha al bloque que guarda. Empieza con la raíz. En cada vuelta se saca el primero que espera, se escribe, y sus hijos se ponen al final de la cola. Como los hijos del 30 se ponen detrás del 70, el 70 sale antes que ellos.

Aquí la cola no es circular: con 6 nodos y 8 casillas, no hace falta. `primero` avanza, `ultimo` también, y la cola está vacía cuando se alcanzan. Este recorrido, en anchura, es el que encuentra el camino más corto en un laberinto o en una red: mira primero todo lo que está a un paso, después a dos…
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Datos ordenados para buscar deprisa | Un árbol a mano | No viene un árbol: una lista ordenada y `bisect` | `BTreeSet` y `BTreeMap` |
| Insertar | Bajar hasta un hueco | `bisect.insort(lista, x)`, que corre los de detrás | `conjunto.insert(x)`, y se reequilibra solo |
| Recorrer en orden | Recursión: izquierda, nodo, derecha | La lista ya está ordenada | Recorrer el `BTreeSet` da los valores de menor a mayor |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. Un `BTreeSet` es un **árbol B**: cada nodo guarda varios valores seguidos y tiene más de dos hijos, para que el procesador lea menos trozos de memoria. Es el mismo tipo de árbol que usan los índices de una base de datos.
:::

## Conexiones

- Los índices del [capítulo 18 del libro de SQL](https://sql.antonychanes.com/capitulos/indices) son árboles B: por eso un `WHERE` sobre una columna con índice no lee la tabla entera.
- El capítulo 15 ordena con `qsort` y busca con `bsearch` en un array ordenado: la búsqueda binaria, el mismo «¿mayor o menor?», sin nodos ni flechas.

## La grieta

Un árbol equilibrado encuentra cualquier dato en unos 20 pasos entre un millón. Es mucho mejor que una lista, pero cada paso es un salto a otro bloque del montón. ¿Se puede encontrar un dato en un solo paso, yendo directo a su sitio, como en una taquilla en la que el número dice dónde está tu ropa? Es el capítulo 14: tablas hash.

## Ejercicios

1. **Dibujar.** Dibuja el árbol que queda al insertar 8, 3, 10, 1, 6, 14 y 4, en ese orden. ¿Qué escribe el recorrido en orden? ¿Cuál es su altura?

2. **El mínimo.** Escribe `int minimo(const struct arbol *a)`, sin recursión, para un árbol que no está vacío. ¿Dónde está siempre el mínimo? ¿Y el máximo?

3. **Contar.** Escribe `int cuenta(const struct arbol *a)`, recursiva, que devuelva cuántos nodos tiene un árbol.

4. **Los otros dos recorridos.** Con el árbol del apartado 3, ¿qué escriben el preorden y el postorden?

5. **Cuántas preguntas.** ¿Cuántos pasos da, como mucho, una búsqueda en un árbol equilibrado de 1 000 000 de nodos? ¿Y en uno degenerado?

6. **Repetidos.** ¿Qué hace `inserta` con un valor que ya está? Inserta 50 dos veces y mira dónde queda el segundo.

::::{div}
:class: afondo
7. **Borrar.** Borrar una hoja es fácil, y un nodo con un solo hijo, también: el hijo ocupa su sitio. ¿Y un nodo con dos hijos? Escribe `struct arbol *borra(struct arbol *a, int x)`, que en ese caso copie en el nodo el mínimo de su subárbol derecho y borre después ese mínimo. Pruébalo borrando el 30 del árbol del apartado 1.

8. **¿Es de búsqueda?** Escribe `int es_busqueda(const struct arbol *a, long min, long max)`, que compruebe que todos los valores están entre `min` y `max` y que la regla se cumple en todos los nodos. ¿Por qué no basta con comparar cada nodo con sus dos hijos?
::::

## Solucionario

1. La raíz es el 8. A su izquierda, el 3, con el 1 a la izquierda y el 6 a la derecha; el 4 cuelga a la izquierda del 6. A la derecha del 8, el 10, con el 14 a su derecha. En orden: `1 3 4 6 8 10 14`. Altura 4: 8, 3, 6, 4.
2. `int minimo(const struct arbol *a) { while (a->izq != NULL) a = a->izq; return a->valor; }`. El mínimo está siempre bajando por la izquierda hasta que no se puede más; el máximo, bajando por la derecha.
3. `int cuenta(const struct arbol *a) { if (a == NULL) return 0; return 1 + cuenta(a->izq) + cuenta(a->der); }`. Con el árbol del apartado 1, 5.
4. Preorden, el nodo antes que sus hijos: `40 20 10 30 60`. Postorden, después: `10 30 20 60 40`.
5. 20 pasos: con 20 niveles caben 2²⁰ − 1 = 1 048 575 nodos. En uno degenerado, hasta 1 000 000.
6. Un valor igual no es menor, así que va a la derecha. El segundo 50 entra en el subárbol derecho y, como allí todos son mayores, baja por la izquierda hasta que encuentra un hueco; si a la derecha no hay nada, se queda ahí mismo. Con el árbol del apartado 1, a la izquierda del 70. Muchos árboles prefieren no guardar repetidos: si el valor ya está, no hacen nada.

::::{div}
:class: afondo
7. Con dos hijos, el mínimo del subárbol derecho es el siguiente en orden: si se pone en el sitio del borrado, la regla se sigue cumpliendo. Al borrar el 30 del árbol del apartado 1, su sitio lo ocupa el 40, y el recorrido en orden queda `20 40 50 70`. La solución completa, comprobada, está en [`comprobaciones/13-arboles-g.c`](https://github.com/achanesespigares/c-acinstitut/blob/main/comprobaciones/13-arboles-g.c), en el repositorio del libro.
8. `int es_busqueda(const struct arbol *a, long min, long max) { if (a == NULL) return 1; if (a->valor < min || a->valor > max) return 0; return es_busqueda(a->izq, min, a->valor - 1L) && es_busqueda(a->der, a->valor, max); }`, y se llama con `INT_MIN` e `INT_MAX`, de `<limits.h>`. Los límites son `long` para que la resta no se desborde si un valor es `INT_MIN`. Comparar con los hijos no basta: en un árbol con raíz 50, un 30 a su izquierda y un 60 a la derecha del 30, cada nodo cumple con sus hijos, pero el 60 está a la izquierda del 50.
::::
