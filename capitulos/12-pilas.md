---
title: Pilas y colas
subtitle: Lo último que entra, o lo primero
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

En el fregadero, los platos limpios se apilan: el último que se seca queda arriba, y es el primero que se coge para poner la mesa. Nadie saca el de abajo del todo.

En la cola del supermercado pasa lo contrario: el primero que llega es el primero que paga. Los que llegan se ponen al final, y la caja atiende por delante.

Dos formas de guardar cosas para después, y las dos son sencillas porque solo se toca un extremo o los dos extremos, nunca el medio.

## La pregunta

En el capítulo 11, el último nodo que entraba por delante era el primero que se veía. ¿Para qué sirve una fila así? ¿Y cómo se hace una en la que el primero que entra es el primero que sale, sin recorrer la lista entera cada vez que llega alguien?

## La idea

- Una **pila** (*stack*) deja meter y sacar solo por un extremo, la **cima**. Lo último que entra es lo primero que sale. Las dos operaciones se llaman `push`, meter, y `pop`, sacar.
- Una **cola** (*queue*) mete por un extremo, el final, y saca por el otro, el principio. Lo primero que entra es lo primero que sale.

Las dos se pueden hacer con una lista enlazada o con un array. Lo que las define no es cómo guardan los datos, sino por dónde dejan entrar y salir.

## Construcción

### 1 · Una pila de nodos

Una pila es una lista enlazada en la que solo se toca el primer nodo. Para no pasar punteros a punteros, la pila es un `struct` con un campo, la `cima`, y las funciones reciben su dirección.

:::{tip} Predice
Se meten 1, 2 y 3, y después se sacan todos. ¿En qué orden salen?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *sig;
};

struct pila {
    struct nodo *cima;
};

void push(struct pila *p, int valor) {
    struct nodo *n = malloc(sizeof(struct nodo));
    if (n == NULL)
        exit(1);
    n->valor = valor;
    n->sig = p->cima;
    p->cima = n;
}

int pop(struct pila *p) {
    struct nodo *n = p->cima;
    int valor = n->valor;
    p->cima = n->sig;
    free(n);
    return valor;
}

int main(void) {
    struct pila p = {NULL};
    for (int i = 1; i <= 3; i++)
        push(&p, i);
    while (p.cima != NULL)
        printf("%d ", pop(&p));
    printf("\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/12-pilas-1.json","config":{"etiqueta":"pila","idea":"Una pila mete y saca por la cima: el último nodo que entra es el primero que sale.","titulo":"Meter y sacar por arriba"}}
```

Escribe `3 2 1`. `push` es el «al principio» del capítulo 11: un nodo nuevo que apunta a la cima vieja, y la cima pasa a ser él. Fíjate en la línea 19: `p->cima` cambia a través del puntero `p`, así que cambia la pila de `main`.

`pop` hace lo contrario: guarda el nodo de la cima y su valor, mueve la cima al siguiente y libera el nodo. Cuando la cima vuelve a ser `NULL`, la pila está vacía y el bucle de la línea 34 termina. No queda nada en el montón: cada `push` tuvo su `pop`, y cada `malloc`, su `free`.

### 2 · Paréntesis que cierran bien

Una pila recuerda lo que falta por cerrar, en el orden en que hay que cerrarlo. Es justo lo que necesita un compilador para saber si las llaves, los corchetes y los paréntesis de un programa están bien puestos.

:::{tip} Predice
`{a[(b)c]}` está bien cerrado y `(a]` no. ¿Qué hay en la pila justo antes de leer la `b`?
:::

```c
#include <stdio.h>

char pareja(char cierra) {
    if (cierra == ')')
        return '(';
    if (cierra == ']')
        return '[';
    return '{';
}

int equilibrado(const char *s) {
    char pila[16] = "";
    int n = 0;
    for (; *s != '\0'; s++) {
        if (*s == '(' || *s == '[' || *s == '{') {
            if (n == 15)
                return 0;
            pila[n++] = *s;
        } else if (*s == ')' || *s == ']' || *s == '}') {
            if (n == 0 || pila[n - 1] != pareja(*s))
                return 0;
            pila[--n] = '\0';
        }
    }
    return n == 0;
}

int main(void) {
    printf("%d\n", equilibrado("{a[(b)c]}"));
    printf("%d\n", equilibrado("(a]"));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/12-pilas-2.json","config":{"etiqueta":"paréntesis","idea":"Cada símbolo que abre se mete en la pila. Cada uno que cierra tiene que coincidir con la cima, y la saca.","titulo":"Lo que falta por cerrar"}}
```

Esta pila es un array de `char` con un contador, `n`, que dice cuántos hay. Como el array empieza lleno de ceros y la línea 22 vuelve a poner un cero al sacar, el visualizador lo enseña como un texto: antes de la `b`, la pila es `{[(`. Lo que falta por cerrar, con lo más urgente al final.

Cada símbolo que cierra mira la cima, `pila[n - 1]`: si no es su pareja, la expresión está mal. Al acabar, la pila tiene que estar vacía. Así que hay tres maneras de fallar: cerrar con el símbolo equivocado, como `(a]`, cerrar algo que no se abrió, y dejar algo abierto. La línea 29 escribe `1` y la 30, `0`.

La línea 16 cuida el otro borde: con 15 símbolos abiertos, la pila está llena (el último sitio queda para el cero), y la función se rinde en lugar de escribir fuera del array.

### 3 · Una cola con dos punteros

Una cola mete por el final y saca por el principio. Con una lista, sacar por delante es fácil, pero meter por detrás obligaría a recorrerla entera para encontrar el último nodo. La solución es guardar también un puntero al último.

:::{tip} Predice
Se encolan 1, 2 y 3, y después se desencolan todos. ¿En qué orden salen? ¿Qué vale `c.ultimo` al final?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *sig;
};

struct cola {
    struct nodo *primero;
    struct nodo *ultimo;
};

void encola(struct cola *c, int valor) {
    struct nodo *n = malloc(sizeof(struct nodo));
    if (n == NULL)
        exit(1);
    n->valor = valor;
    n->sig = NULL;
    if (c->ultimo == NULL)
        c->primero = n;
    else
        c->ultimo->sig = n;
    c->ultimo = n;
}

int desencola(struct cola *c) {
    struct nodo *n = c->primero;
    int valor = n->valor;
    c->primero = n->sig;
    if (c->primero == NULL)
        c->ultimo = NULL;
    free(n);
    return valor;
}

int main(void) {
    struct cola c = {NULL, NULL};
    for (int i = 1; i <= 3; i++)
        encola(&c, i);
    while (c.primero != NULL)
        printf("%d ", desencola(&c));
    printf("\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/12-pilas-3.json","config":{"etiqueta":"cola","idea":"Una cola guarda dónde empieza y dónde acaba: mete detrás del último y saca el primero, sin recorrer nada.","titulo":"El primero que llega, el primero que sale"}}
```

Escribe `1 2 3`. `encola` engancha el nodo nuevo detrás del último, línea 23, y lo convierte en el último, línea 24. Si la cola estaba vacía, el nodo nuevo es a la vez el primero y el último: es el caso de la línea 21. Meter cuesta lo mismo con 3 nodos que con un millón.

`desencola` saca el primero, como el `pop` de la pila. Cuando saca el último que quedaba, la línea 32 pone también `ultimo` a `NULL`. Si no, se quedaría apuntando a un nodo liberado, y el siguiente `encola` escribiría en él.

### 4 · Una cola en un array que da la vuelta

Con un array de tamaño fijo, una cola tiene un problema: si saca por delante y mete por detrás, el principio se va desplazando, y al llegar al final del array ya no queda sitio aunque delante haya huecos. La solución es dar la vuelta: después del último sitio viene otra vez el primero. Es una **cola circular**.

`#define CAP 4` le pide al preprocesador, el del capítulo 1, que cambie `CAP` por `4` en todo el programa antes de compilarlo. Así el tamaño se escribe una sola vez.

:::{tip} Predice
Caben 4. Se meten 1, 2 y 3, se sacan dos, y se meten 4, 5 y 6. ¿En qué casilla del array cae el 6?
:::

```c
#include <stdio.h>

#define CAP 4

struct cola {
    int datos[CAP];
    int principio;
    int n;
};

void encola(struct cola *c, int valor) {
    if (c->n == CAP)
        return;
    c->datos[(c->principio + c->n) % CAP] = valor;
    c->n++;
}

int desencola(struct cola *c) {
    int valor = c->datos[c->principio];
    c->principio = (c->principio + 1) % CAP;
    c->n--;
    return valor;
}

int main(void) {
    struct cola c = {{0}, 0, 0};
    encola(&c, 1);
    encola(&c, 2);
    encola(&c, 3);
    printf("%d ", desencola(&c));
    printf("%d\n", desencola(&c));
    encola(&c, 4);
    encola(&c, 5);
    encola(&c, 6);
    while (c.n > 0)
        printf("%d ", desencola(&c));
    printf("\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/12-pilas-4.json","config":{"etiqueta":"circular","idea":"En una cola circular, el índice da la vuelta con el resto de dividir: después del último sitio viene el primero.","titulo":"Cuatro sitios en círculo"}}
```

La cola no guarda dónde acaba: guarda dónde empieza, `principio`, y cuántos hay, `n`. El sitio del siguiente es `(principio + n) % CAP`, el resto de dividir entre 4, que siempre cae entre 0 y 3.

Después de sacar el 1 y el 2, `principio` vale 2 y en la cola solo queda el 3, en `datos[2]`. El 4 va a `datos[3]`. El 5 tocaría en el sitio 4, que no existe: `(2 + 2) % 4` es 0, y va a `datos[0]`, donde estaba el 1. El 6 va a `datos[1]`. En el visualizador, el array queda `{5, 6, 3, 4}`, pero la cola, leída desde `principio`, es `3 4 5 6`. Es lo que escribe la línea 36.

### 5 · Sacar de una pila vacía

¿Y si se saca de una pila que no tiene nada?

:::{tip} Predice
Se mete un número y se sacan dos. ¿Qué pasa en el segundo `pop`?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *sig;
};

struct pila {
    struct nodo *cima;
};

void push(struct pila *p, int valor) {
    struct nodo *n = malloc(sizeof(struct nodo));
    if (n == NULL)
        exit(1);
    n->valor = valor;
    n->sig = p->cima;
    p->cima = n;
}

int pop(struct pila *p) {
    struct nodo *n = p->cima;
    int valor = n->valor;
    p->cima = n->sig;
    free(n);
    return valor;
}

int main(void) {
    struct pila p = {NULL};
    push(&p, 1);
    printf("%d\n", pop(&p));
    printf("%d\n", pop(&p));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/12-pilas-5.json","config":{"etiqueta":"pila vacía","idea":"Sacar de una pila vacía es leer el valor de un nodo que no existe: el puntero es NULL.","titulo":"Un pop de más"}}
```

El primer `pop` saca el 1, y la cima vuelve a `NULL`. En el segundo, `n` vale `NULL`, y la línea 24 intenta leer `n->valor`: el valor de un nodo en la dirección 0. El sistema para el programa con `SIGSEGV`, como el `NULL` del capítulo 6.

`pop` no puede devolver nada razonable de una pila vacía. Quien la llama tiene que preguntar antes, `p.cima != NULL`, como hace el bucle del apartado 1. O `pop` puede devolver si ha podido sacar algo y dar el valor por un puntero: `int pop(struct pila *p, int *valor)`, que devuelve 0 si está vacía. Así lo hace el ejercicio 2.

::::{div}
:class: afondo
### 6 · Una calculadora sin paréntesis

En la **notación polaca inversa**, el operador va detrás de sus dos números: `3 4 +` es 3 + 4. Así no hacen falta paréntesis: `3 4 + 2 *` es (3 + 4) · 2. Las calculadoras de HP funcionaban así, y se calcula con una pila.

:::{tip} Predice
Cada número se mete en la pila; cada operador saca dos, opera y mete el resultado. ¿Qué escribe la línea 17?
:::

```c
#include <stdio.h>
#include <ctype.h>

int main(void) {
    const char *expr = "3 4 + 2 *";
    int pila[8] = {0};
    int n = 0;
    for (const char *s = expr; *s != '\0'; s++) {
        if (isdigit((unsigned char) *s))
            pila[n++] = *s - '0';
        else if (*s == '+' || *s == '*') {
            int b = pila[--n];
            int a = pila[--n];
            pila[n++] = *s == '+' ? a + b : a * b;
        }
    }
    printf("%d\n", pila[0]);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/12-pilas-6.json","config":{"etiqueta":"polaca inversa","idea":"Con el operador detrás de los números, una pila basta para calcular, sin paréntesis ni prioridades.","titulo":"3 4 + 2 *"}}
```

Escribe `14`. Mira la pila en el visualizador: entra el 3, entra el 4; el `+` saca el 4 y el 3 y mete un 7; entra el 2; el `*` saca el 2 y el 7 y mete un 14. Al final, en la pila solo queda el resultado.

Las casillas por encima de `n` se quedan con valores viejos, como el 2 en `pila[1]`. No importa: para la pila solo cuenta lo que hay por debajo de `n`.

`isdigit`, de `<ctype.h>`, dice si un carácter es una cifra, y `*s - '0'` la convierte en su valor: los códigos de `'0'` a `'9'` van seguidos, así que `'3' - '0'` es 3. El `(unsigned char)` evita un fallo con los bytes de más de 127, como los de la `ñ` del capítulo 8.

Los compiladores hacen lo mismo con las expresiones de un programa: las pasan a este orden y las calculan con una pila. Y el propio programa, al ejecutarse, guarda sus llamadas en otra: la pila del capítulo 5, en la que la última función llamada es la primera que vuelve.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Pila | A mano: una lista o un array con un contador | `list`: `append` y `pop` | `Vec`: `push` y `pop` |
| Sacar de una pila vacía | `SIGSEGV`, o lo que haya en la memoria | Error `IndexError` | `pop()` devuelve `None` |
| Cola | A mano: dos punteros, o un array circular | `collections.deque`: `append` y `popleft` | `VecDeque`: `push_back` y `pop_front` |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. `deque` y `VecDeque` meten y sacan por los dos extremos sin mover nada. El `VecDeque` de Rust es un array circular como el del apartado 4, que crece cuando se llena.
:::

## Conexiones

- La pila de llamadas del capítulo 5 es una pila de verdad: cada llamada pone un marco en la cima, y cada `return` lo saca.
- En el capítulo 13, recorrer un árbol por niveles usa una cola, y recorrerlo en profundidad, una pila.

## La grieta

Buscar un dato en una lista, en una pila o en una cola es recorrerlas hasta encontrarlo: con un millón de nodos, hasta un millón de saltos. En una guía de teléfonos nadie busca así: se abre por la mitad y se descarta la mitad que no toca. ¿Y si cada nodo tuviera dos flechas, una hacia los menores y otra hacia los mayores? Es el capítulo 13: árboles binarios.

## Ejercicios

1. **El orden de salida.** Con una pila vacía: `push(1)`, `push(2)`, `pop`, `push(3)`, `pop`, `pop`. ¿Qué escriben los tres `pop`? ¿Y con una cola, cambiando `push` por `encola` y `pop` por `desencola`?

2. **Un `pop` que avisa.** Escribe `int pop_seguro(struct pila *p, int *valor)`, que devuelva 0 si la pila está vacía y 1 si ha sacado algo, dejando el valor en `*valor`. Pruébalo sacando dos veces de una pila con un solo número.

3. **Tres maneras de fallar.** ¿Qué devuelve `equilibrado` con `"(]"`, con `"(("` y con `"())"`? ¿Cuál de las tres comprobaciones lo detecta en cada caso?

4. **Sin puntero al último.** Si la cola del apartado 3 no guardara `ultimo`, ¿cuántos saltos daría `encola` con una cola de `n` nodos?

5. **La vuelta.** En la cola circular del apartado 4, con `principio` en 3 y 2 elementos, ¿en qué casilla va el siguiente? ¿Qué hace `encola` si la cola tiene ya 4?

6. **Vaciar la pila.** Escribe `void vacia(struct pila *p)`, que libere todos los nodos de una pila. Usa `pop`.

::::{div}
:class: afondo
7. **Una cuenta más larga.** Con el programa del apartado 6, ¿cuánto da `5 1 2 + 4 * + 3 -`? Tendrás que añadir la resta, con cuidado con el orden de los dos números.

8. **Darle la vuelta a un texto.** Con una pila de `char`, escribe un programa que escriba `Hola` al revés: `aloH`.
::::

## Solucionario

1. Con la pila: `2`, `3` y `1`. Con la cola: `1`, `2` y `3`, en el orden en que entraron.
2. `int pop_seguro(struct pila *p, int *valor) { if (p->cima == NULL) return 0; *valor = pop(p); return 1; }`. Con un solo número, la primera llamada devuelve 1 y deja el número; la segunda devuelve 0 y no toca `*valor`.
3. Los tres dan 0. `"(]"` lo detecta la comparación con la pareja: la cima es `(` y llega un `]`. `"(("`, el final: quedan 2 en la pila. `"())"`, el `n == 0`: llega un `)` con la pila vacía.
4. `n - 1` saltos para llegar al último. Encolar un millón de datos costaría casi medio billón de saltos en total; con `ultimo`, un millón de pasos.
5. En `(3 + 2) % 4`, la casilla 1. Con 4 elementos, la cola está llena, y la línea 12 hace que `encola` vuelva sin meter nada. En un programa de verdad, habría que avisar de que el dato no ha entrado.
6. `void vacia(struct pila *p) { while (p->cima != NULL) pop(p); }`. Después, `p->cima` es `NULL` y la pila se puede volver a usar.

::::{div}
:class: afondo
7. 14: 1 + 2 = 3, 3 · 4 = 12, 5 + 12 = 17, 17 − 3 = 14. Para restar, el primer número que sale de la pila es el de la derecha: `int b = pila[--n]; int a = pila[--n];` y después `a - b`, no `b - a`.
8. `const char *s = "Hola"; char pila[16]; int n = 0; for (; *s != '\0'; s++) pila[n++] = *s; while (n > 0) putchar(pila[--n]); putchar('\n');`. Escribe `aloH`. `putchar`, de `<stdio.h>`, escribe un solo carácter.
::::
