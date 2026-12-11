---
title: Tablas hash
subtitle: Ir directo al sitio
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

En el guardarropa de un teatro no buscas tu abrigo percha por percha. Al dejarlo te dan una ficha con un número, y con ese número la persona del mostrador va directa al gancho que toca.

El número no dice nada del abrigo. Solo dice dónde está.

## La pregunta

Un árbol equilibrado encuentra un dato entre un millón en unos 20 pasos, y una lista necesita hasta un millón. ¿Se puede hacer como en el guardarropa: calcular el sitio a partir del dato y buscar solo ahí?

## La idea

Una **tabla hash** es un array de **cubetas**. Para saber en qué cubeta va una clave, una **función hash** la convierte en un número, y el resto de dividir ese número entre el número de cubetas da la cubeta: con 7 cubetas, un número entre 0 y 6.

```c
unsigned long i = hash(clave) % 7;
```

La misma clave da siempre el mismo número, así que para buscarla se calcula otra vez su cubeta y se mira solo ahí.

Hay más claves posibles que cubetas, así que a veces dos claves caen en la misma: es una **colisión**. No se pueden evitar, solo repartir bien. La forma más sencilla de guardar las que chocan es que cada cubeta sea una lista enlazada, como las del capítulo 11: es el **encadenamiento**.

## Construcción

### 1 · Una función hash

La función hash de este capítulo es **djb2**, que Daniel J. Bernstein publicó hace años en el grupo de noticias `comp.lang.c`. Empieza en 5381 y, por cada letra, multiplica por 33 y suma el código de la letra.

:::{tip} Predice
¿Qué número sale para «sol», si `s` vale 115, `o` 111 y `l` 108? ¿En qué cubeta cae, de 7?
:::

```c
#include <stdio.h>

unsigned long hash(const char *s) {
    unsigned long h = 5381;
    while (*s != '\0') {
        h = h * 33 + (unsigned char) *s;
        s++;
    }
    return h;
}

int main(void) {
    const char *palabras[] = {"sol", "mar", "luna"};
    for (int i = 0; i < 3; i++) {
        unsigned long h = hash(palabras[i]);
        printf("%s: %lu, cubeta %lu\n", palabras[i], h, h % 7);
    }
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/14-hash-1.json","config":{"etiqueta":"djb2","idea":"Una función hash convierte la clave en un número. Con el resto entre el número de cubetas, ese número dice en qué cubeta va.","titulo":"De una palabra a un número"}}
```

Para «sol», `h` empieza en 5381. La `s`: 5381 · 33 + 115 = 177 688. La `o`: 177 688 · 33 + 111 = 5 863 815. La `l`: 5 863 815 · 33 + 108 = 193 506 003. El resto entre 7 es 5, y la línea 16 escribe `sol: 193506003, cubeta 5`. «mar» va a la cubeta 1 y «luna», a la 2.

Cada letra multiplica por 33 todo lo que había antes, así que importa en qué orden van: «sol» y «los» dan números distintos. Por qué 33 funciona mejor que otros números nunca se ha explicado del todo: es una elección que da buenos resultados en la práctica.

`h` es `unsigned long`, de 8 bytes y sin signo. Con palabras largas el número no cabe, pero en un tipo sin signo C lo hace dar la vuelta, como un cuentakilómetros, y el resultado sigue siendo el mismo cada vez. Y la conversión a `unsigned char` de la línea 6 es por las letras con tilde: en UTF-8 son bytes de 128 o más, que en un `char` con signo serían negativos (capítulo 8).

### 2 · Cubetas con listas

La tabla es un array de 7 punteros, uno por cubeta, y cada uno apunta a la primera entrada de su lista. Cada **entrada** guarda la clave, su valor y la flecha a la siguiente.

:::{tip} Predice
Se insertan «sol», «mar», «luna» y «sal», en ese orden. «sal» cae en la cubeta 5, la de «sol». ¿Cuántas claves mira `busca` para encontrar «sol»? ¿Y para «rio»?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CUBETAS 7

struct entrada {
    const char *clave;
    int valor;
    struct entrada *sig;
};

unsigned long hash(const char *s) {
    unsigned long h = 5381;
    while (*s != '\0') {
        h = h * 33 + (unsigned char) *s;
        s++;
    }
    return h;
}

void inserta(struct entrada *tabla[], const char *clave, int valor) {
    unsigned long i = hash(clave) % CUBETAS;
    struct entrada *e = malloc(sizeof(struct entrada));
    if (e == NULL)
        exit(1);
    e->clave = clave;
    e->valor = valor;
    e->sig = tabla[i];
    tabla[i] = e;
}

struct entrada *busca(struct entrada *tabla[], const char *clave) {
    struct entrada *e = tabla[hash(clave) % CUBETAS];
    while (e != NULL && strcmp(e->clave, clave) != 0)
        e = e->sig;
    return e;
}

void vacia(struct entrada *tabla[]) {
    for (int i = 0; i < CUBETAS; i++)
        while (tabla[i] != NULL) {
            struct entrada *sig = tabla[i]->sig;
            free(tabla[i]);
            tabla[i] = sig;
        }
}

int main(void) {
    struct entrada *tabla[CUBETAS] = {NULL};
    inserta(tabla, "sol", 1);
    inserta(tabla, "mar", 2);
    inserta(tabla, "luna", 3);
    inserta(tabla, "sal", 4);
    struct entrada *e = busca(tabla, "sol");
    printf("sol: %d\n", e != NULL ? e->valor : 0);
    e = busca(tabla, "rio");
    printf("rio: %s\n", e != NULL ? "está" : "no está");
    vacia(tabla);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/14-hash-2.json","config":{"etiqueta":"encadenamiento","idea":"Cada cubeta es una lista. Insertar es ponerse al principio de la lista de su cubeta; buscar es recorrer solo esa lista.","titulo":"Siete cubetas, cuatro claves"}}
```

`tabla` empieza con sus 7 punteros a `NULL`: con `= {NULL}`, C pone a cero todos los que no se nombran. `inserta` calcula la cubeta y pone la entrada nueva al principio de su lista, como `nuevo` en el capítulo 11: es lo más rápido, no hay que recorrer nada.

«sal» llega a la cubeta 5 cuando ya está «sol», y se pone delante. Por eso `busca` mira primero «sal», que no es, y después «sol»: dos comparaciones, y la línea 56 escribe `sol: 1`. «rio» va a la cubeta 2, donde solo está «luna». No es, la lista se acaba y `busca` devuelve `NULL`: `rio: no está`.

Las claves se comparan con `strcmp`, no con `==`, porque `==` compara direcciones (capítulo 8). Y en la línea 35, `e != NULL` va antes que `e->clave`: es el orden del capítulo 13. Las claves de las entradas apuntan a los literales del programa, que no se mueven: en el visualizador, cada una lleva su flecha a `"sol"` o a `"mar"`, de solo lectura.

### 3 · Contar palabras

Con una tabla hash, contar cuántas veces sale cada palabra de un texto es buscarla: si ya está, se suma uno a su valor; si no, se inserta con un 1.

:::{tip} Predice
El texto es «el sol y el mar y el cielo». «mar» y «cielo» caen en la misma cubeta, la 1. ¿En qué orden escribe las palabras el bucle de la línea 52?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CUBETAS 7

struct entrada {
    const char *clave;
    int valor;
    struct entrada *sig;
};

unsigned long hash(const char *s) {
    unsigned long h = 5381;
    while (*s != '\0') {
        h = h * 33 + (unsigned char) *s;
        s++;
    }
    return h;
}

void cuenta(struct entrada *tabla[], const char *palabra) {
    unsigned long i = hash(palabra) % CUBETAS;
    for (struct entrada *e = tabla[i]; e != NULL; e = e->sig)
        if (strcmp(e->clave, palabra) == 0) {
            e->valor++;
            return;
        }
    struct entrada *e = malloc(sizeof(struct entrada));
    if (e == NULL)
        exit(1);
    e->clave = palabra;
    e->valor = 1;
    e->sig = tabla[i];
    tabla[i] = e;
}

void vacia(struct entrada *tabla[]) {
    for (int i = 0; i < CUBETAS; i++)
        while (tabla[i] != NULL) {
            struct entrada *sig = tabla[i]->sig;
            free(tabla[i]);
            tabla[i] = sig;
        }
}

int main(void) {
    const char *texto[] = {"el", "sol", "y", "el", "mar", "y", "el", "cielo"};
    struct entrada *tabla[CUBETAS] = {NULL};
    for (int i = 0; i < 8; i++)
        cuenta(tabla, texto[i]);
    for (int i = 0; i < CUBETAS; i++)
        for (struct entrada *e = tabla[i]; e != NULL; e = e->sig)
            printf("%s %d\n", e->clave, e->valor);
    vacia(tabla);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/14-hash-3.json","config":{"etiqueta":"contar","idea":"Para contar, se busca la palabra en su cubeta: si está, se suma uno; si no, se añade con un 1. Cada palabra cuesta lo que mide su lista.","titulo":"Cinco palabras distintas, ocho en total"}}
```

Escribe `cielo 1`, `mar 1`, `el 3`, `sol 1` e `y 2`. Los números están bien; el orden no es ni el del texto ni el alfabético: es el de las cubetas, 1, 3, 5 y 6, y dentro de cada una, de la última que llegó a la primera. Una tabla hash guarda cada cosa donde dice su número, y no recuerda nada más.

En el visualizador, la segunda vez que llega «el», `cuenta` encuentra su entrada en la cubeta 3 a la primera y solo cambia su `valor`: no hay `malloc`. Al final hay 5 bloques en el montón, uno por palabra distinta, y `vacia` los libera todos.

### 4 · Una tabla que crece

Si cada cubeta tiene unas pocas claves, buscar es casi ir directo. Pero con 7 cubetas y 1000 claves, cada lista tendría unas 143: sería otra vez recorrer listas. Lo que importa es el **factor de carga**, las claves entre las cubetas: es lo que mide, de media, cada lista.

Por eso una tabla que va a crecer tiene que poder cambiar de tamaño. Aquí las cubetas son un array del montón, y la tabla crece cuando tiene tantas claves como cubetas.

:::{tip} Predice
La tabla empieza con 3 cubetas, y «sol» y «mar» caen las dos en la 0. Al llegar la cuarta clave, crece a 7. ¿Siguen «sol» y «mar» juntas?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct entrada {
    const char *clave;
    int valor;
    struct entrada *sig;
};

struct tabla {
    struct entrada **cubetas;
    int n_cubetas;
    int n;
};

unsigned long hash(const char *s) {
    unsigned long h = 5381;
    while (*s != '\0') {
        h = h * 33 + (unsigned char) *s;
        s++;
    }
    return h;
}

void crece(struct tabla *t) {
    int nuevas = 2 * t->n_cubetas + 1;
    struct entrada **c = calloc(nuevas, sizeof(struct entrada *));
    if (c == NULL)
        exit(1);
    for (int i = 0; i < t->n_cubetas; i++)
        while (t->cubetas[i] != NULL) {
            struct entrada *e = t->cubetas[i];
            t->cubetas[i] = e->sig;
            unsigned long j = hash(e->clave) % nuevas;
            e->sig = c[j];
            c[j] = e;
        }
    free(t->cubetas);
    t->cubetas = c;
    t->n_cubetas = nuevas;
}

void inserta(struct tabla *t, const char *clave, int valor) {
    if (t->n == t->n_cubetas)
        crece(t);
    unsigned long i = hash(clave) % t->n_cubetas;
    struct entrada *e = malloc(sizeof(struct entrada));
    if (e == NULL)
        exit(1);
    e->clave = clave;
    e->valor = valor;
    e->sig = t->cubetas[i];
    t->cubetas[i] = e;
    t->n++;
}

int main(void) {
    struct tabla t = {calloc(3, sizeof(struct entrada *)), 3, 0};
    if (t.cubetas == NULL)
        return 1;
    inserta(&t, "sol", 1);
    inserta(&t, "mar", 2);
    inserta(&t, "luna", 3);
    inserta(&t, "flor", 4);
    printf("%d claves en %d cubetas\n", t.n, t.n_cubetas);
    for (int i = 0; i < t.n_cubetas; i++)
        while (t.cubetas[i] != NULL) {
            struct entrada *sig = t.cubetas[i]->sig;
            free(t.cubetas[i]);
            t.cubetas[i] = sig;
        }
    free(t.cubetas);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/14-hash-4.json","config":{"etiqueta":"crecer","idea":"Al cambiar el número de cubetas, cambia el resto de cada clave: hay que recolocarlas todas. Las entradas no se copian, solo se cambian de lista.","titulo":"De 3 a 7 cubetas"}}
```

Con 3 cubetas, «sol» y «mar» van a la 0 y «luna», a la 1. Al insertar «flor», `n` vale 3, igual que `n_cubetas`, y `crece` pide con `calloc` un array de 7 punteros, todos a cero: en este ordenador, como en casi todos, un puntero con todos sus bytes a cero es `NULL`.

Después saca una a una las entradas de las cubetas viejas y las pone en su cubeta nueva. Con 7 cubetas, el resto de cada clave es otro: «sol» va a la 5 y «mar», a la 1. Ya no están juntas. Por eso no basta un `realloc` como el del capítulo 10: con más cubetas, todo cambia de sitio.

Mira el montón mientras crece: las entradas son los mismos bloques de antes, en las mismas direcciones, y solo cambian sus flechas `sig`. Lo único nuevo es el array de 7 cubetas, y el de 3 se libera en la línea 38. «flor» llega ya a la tabla grande, a la cubeta 1, delante de «mar». Su entrada ocupa el sitio que ha dejado el array viejo: el montón aprovecha el hueco, como en el capítulo 10, y vuelve a ser el bloque 1. La línea 65 escribe `4 claves en 7 cubetas`.

Crecer cuesta recolocarlo todo, pero como la tabla más que se dobla cada vez, pasa pocas veces: de 3 a 1000 claves, solo 8. Repartido entre todas las inserciones, sale a poco por cada una.

### 5 · Una función hash que solo suma

No todas las funciones hash reparten igual de bien.

:::{tip} Predice
`suma` solo suma los códigos de las letras. Se insertan «roma», «amor», «mora» y «ramo». ¿En qué cubetas caen? ¿Cuántas comparaciones hacen falta para encontrar «roma»?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CUBETAS 7

struct entrada {
    const char *clave;
    struct entrada *sig;
};

unsigned long suma(const char *s) {
    unsigned long h = 0;
    while (*s != '\0') {
        h = h + (unsigned char) *s;
        s++;
    }
    return h;
}

void inserta(struct entrada *tabla[], const char *clave) {
    unsigned long i = suma(clave) % CUBETAS;
    struct entrada *e = malloc(sizeof(struct entrada));
    if (e == NULL)
        exit(1);
    e->clave = clave;
    e->sig = tabla[i];
    tabla[i] = e;
}

int comparaciones(struct entrada *tabla[], const char *clave) {
    int veces = 0;
    for (struct entrada *e = tabla[suma(clave) % CUBETAS]; e != NULL; e = e->sig) {
        veces++;
        if (strcmp(e->clave, clave) == 0)
            break;
    }
    return veces;
}

void vacia(struct entrada *tabla[]) {
    for (int i = 0; i < CUBETAS; i++)
        while (tabla[i] != NULL) {
            struct entrada *sig = tabla[i]->sig;
            free(tabla[i]);
            tabla[i] = sig;
        }
}

int main(void) {
    const char *claves[] = {"roma", "amor", "mora", "ramo"};
    struct entrada *tabla[CUBETAS] = {NULL};
    for (int i = 0; i < 4; i++)
        inserta(tabla, claves[i]);
    printf("roma: cubeta %lu, %d comparaciones\n",
           suma("roma") % CUBETAS, comparaciones(tabla, "roma"));
    vacia(tabla);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/14-hash-5.json","config":{"etiqueta":"mala función","idea":"Si muchas claves dan el mismo número, caen en la misma cubeta y la tabla se convierte en una lista.","titulo":"Cuatro anagramas, una cubeta"}}
```

Las cuatro palabras tienen las mismas letras, así que suman lo mismo, 431, y las cuatro van a la cubeta 4. Las otras seis cubetas se quedan vacías. «roma» fue la primera en entrar, así que es la última de la lista, y la línea 55 escribe `roma: cubeta 4, 4 comparaciones`. Es una lista enlazada con seis punteros de más.

Con djb2, el orden de las letras cuenta: las mismas cuatro palabras caen en las cubetas 2, 3, 4 y 2. Una buena función hash cambia mucho el número aunque la clave cambie poco.

Y hay quien choca a propósito: si alguien sabe qué función usa un servidor, puede enviarle miles de claves que caigan en la misma cubeta y volverlo lentísimo. Por eso Python y Rust mezclan en su función hash un número al azar, distinto cada vez que arranca el programa: desde fuera no se puede saber dónde cae cada clave.

::::{div}
:class: afondo
### 6 · Sin listas: buscar la siguiente libre

Hay otra forma de resolver las colisiones, sin nodos ni `malloc`: si la cubeta está ocupada, se prueba la siguiente, y la siguiente, dando la vuelta al llegar al final. Es el **direccionamiento abierto** con **sondeo lineal**. Aquí la tabla es un array de claves, y `NULL` es una casilla libre.

:::{tip} Predice
«sol» y «sal» van a la cubeta 5, y «agua», a la 6. ¿Dónde acaba cada una? Después se borra «sal» poniendo su casilla a `NULL`. ¿Qué escribe la línea 50?
:::

```c
#include <stdio.h>
#include <string.h>

#define CUBETAS 7

unsigned long hash(const char *s) {
    unsigned long h = 5381;
    while (*s != '\0') {
        h = h * 33 + (unsigned char) *s;
        s++;
    }
    return h;
}

void inserta(const char *tabla[], const char *clave) {
    unsigned long i = hash(clave) % CUBETAS;
    while (tabla[i] != NULL)
        i = (i + 1) % CUBETAS;
    tabla[i] = clave;
}

int esta(const char *tabla[], const char *clave) {
    unsigned long i = hash(clave) % CUBETAS;
    while (tabla[i] != NULL) {
        if (strcmp(tabla[i], clave) == 0)
            return 1;
        i = (i + 1) % CUBETAS;
    }
    return 0;
}

void borra(const char *tabla[], const char *clave) {
    unsigned long i = hash(clave) % CUBETAS;
    while (tabla[i] != NULL) {
        if (strcmp(tabla[i], clave) == 0) {
            tabla[i] = NULL;
            return;
        }
        i = (i + 1) % CUBETAS;
    }
}

int main(void) {
    const char *tabla[CUBETAS] = {NULL};
    inserta(tabla, "sol");
    inserta(tabla, "sal");
    inserta(tabla, "agua");
    printf("agua: %d\n", esta(tabla, "agua"));
    borra(tabla, "sal");
    printf("agua: %d\n", esta(tabla, "agua"));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/14-hash-6.json","config":{"etiqueta":"sondeo lineal","idea":"Si la casilla está ocupada, se prueba la siguiente. Para buscar se sigue el mismo camino, y una casilla vacía dice que la clave no está.","titulo":"Un hueco donde no debía"}}
```

«sol» se queda en la 5. «sal» la encuentra ocupada y pasa a la 6. «agua» encuentra la 6 ocupada y, como `(6 + 1) % 7` es 0, da la vuelta y se queda en la 0, como la cola circular del capítulo 12. En el visualizador, cada casilla de `tabla` lleva su flecha al literal que guarda.

`esta` sigue el mismo camino que siguió `inserta`. Para «agua» empieza en la 6, ve «sal», pasa a la 0 y la encuentra: la línea 48 escribe `agua: 1`. Para saber que una clave no está, basta con llegar a una casilla vacía: si la clave existiera, `inserta` la habría puesto ahí o antes.

Por eso no se puede borrar sin más. `borra` deja la 6 a `NULL`, y ahora `esta` empieza en la 6, la ve vacía y para: `agua: 0`, aunque «agua» sigue en la 0. El hueco ha cortado el camino. La solución es dejar en la casilla borrada una marca, una **lápida**, que diga «aquí hubo algo, sigue buscando» (ejercicio 7).

El sondeo tiene otro límite: la tabla nunca puede llenarse del todo, o `inserta` daría vueltas para siempre. Las tablas de verdad crecen mucho antes: el `dict` de Python, cuando se llenan dos tercios.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| La tabla | A mano: un array de cubetas | `dict` (y `set`) | `HashMap` (y `HashSet`) |
| Las colisiones | Listas en cada cubeta, o la siguiente libre | La siguiente libre, por un camino que mezcla bits del número | La siguiente libre, mirando varias casillas a la vez |
| Crecer | A mano | Sola, al llenarse dos tercios | Sola |
| La función hash | La que escribas, siempre igual | Con un número al azar en cada ejecución | SipHash 1-3, con claves al azar |
| Al recorrerla | El orden de las cubetas | El orden en que se insertaron | Cualquiera |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. Contando «el sol y el mar y el cielo», el `dict` de Python sale `{'el': 3, 'sol': 1, 'y': 2, 'mar': 1, 'cielo': 1}`: desde Python 3.7, un `dict` recuerda el orden en que entraron las claves. El `HashMap` de Rust no promete ningún orden, y para escribirlo ordenado hay que ordenarlo antes. `hash("sol")` da en Python un número distinto en cada ejecución, salvo que se fije la variable `PYTHONHASHSEED`.
:::

## Conexiones

- El plan `Hash Join` del [capítulo 7 del libro de SQL](https://sql.antonychanes.com/capitulos/join) es esto: PostgreSQL mete una de las tablas en una tabla hash por la columna del `ON` y busca en ella cada fila de la otra.
- El proyecto del capítulo 26 cuenta las palabras de un libro entero con una tabla como la del apartado 3. Ahí las palabras llegan de un archivo, y cada clave tiene que ser una copia (ejercicio 8).

## La grieta

La tabla cuenta bien, pero escribe las palabras en el orden de sus cubetas: `cielo`, `mar`, `el`, `sol`, `y`. Para ver primero las más repetidas hay que ordenarlas por su número, y para ordenar `struct` por uno de sus campos, la biblioteca de C tiene `qsort`. Solo que `qsort` no sabe qué es «mayor» en tus datos: hay que darle una función que lo decida. Pasar una función a otra función es el capítulo 15: punteros a función.

## Ejercicios

1. **A mano.** Calcula djb2 de «el», sabiendo que `e` vale 101 y `l` 108. ¿En qué cubeta cae, de 7?

2. **`==` en lugar de `strcmp`.** En el programa del apartado 3, cambia `strcmp(e->clave, palabra) == 0` por `e->clave == palabra`. ¿Sigue contando bien? ¿Y si cada palabra fuera una copia hecha con `strdup`?

3. **Cuántas veces crece.** Con la tabla del apartado 4, que empieza con 3 cubetas, ¿cuántas veces crece al insertar 1000 claves? ¿Con cuántas cubetas acaba? ¿Y cuánto mediría cada lista si se quedara en 7?

4. **Ocho cubetas.** Calcula djb2 de «roma», «amor», «mora» y «ramo», y su resto entre 8. ¿Qué pasa? ¿Por qué? *Pista: 33 = 4 · 8 + 1.*

5. **Olvidar vaciar.** Quita `vacia(tabla)` del apartado 3 y compílalo con `-fsanitize=address`. ¿Cuántos bytes se pierden, y por qué esos?

6. **La cubeta más llena.** Escribe `int mas_larga(struct entrada *tabla[])`, que devuelva cuánto mide la lista más larga. ¿Cuánto da con el texto del apartado 3? ¿Y con los cuatro anagramas, usando djb2?

::::{div}
:class: afondo
7. **Lápidas.** Arregla el apartado 6 con una marca `static const char BORRADO[] = "";`: `borra` pone `BORRADO` en lugar de `NULL`, `esta` salta las casillas marcadas sin pararse e `inserta` puede reutilizarlas. Comprueba que «agua» se encuentra después de borrar «sal», y mira dónde va «casa», que cae en la cubeta 5.

8. **Una clave que se mueve.** Lee las palabras de la frase con `sscanf(frase, "%15s%n", palabra, &leidos)` en un `char palabra[16]` y cuenta cada una con `cuenta(tabla, palabra)`. ¿Qué escribe? Arréglalo guardando en cada entrada una copia con `strdup`.
::::

## Solucionario

1. 5381 · 33 + 101 = 177 674, y 177 674 · 33 + 108 = 5 863 350. Como 5 863 350 = 7 · 837 621 + 3, cae en la cubeta 3, la que el apartado 3 le da a «el».
2. Con los literales sigue contando bien, pero por casualidad: GCC guarda cada literal una sola vez, así que los tres `"el"` del texto son la misma dirección, como el `"Hola" == "Hola"` del capítulo 8. Con copias, cada «el» tiene su propia dirección, `==` nunca los ve iguales y salen tres `el 1` y dos `y 1`.
3. Crece 8 veces: 3, 7, 15, 31, 63, 127, 255, 511 y 1023 cubetas, con un factor de carga final de 0,98. Con 7 cubetas, cada lista mediría de media 1000 / 7 ≈ 143.
4. Las cuatro dan resto 4: con 8 cubetas, djb2 las manda todas a la misma, como `suma`. Al multiplicar por 33 = 4 · 8 + 1, el resto entre 8 no cambia, así que el resto final solo depende de 5381 y de la suma de las letras, no de su orden. Con 2, 4, 16 o 32 cubetas pasa lo mismo. Por eso las tablas de este capítulo tienen 7 cubetas, y la del apartado 4 crece a un número impar.
5. LeakSanitizer dice `120 byte(s) leaked in 5 allocation(s)`: las 5 entradas, una por palabra distinta, de 24 bytes cada una: el puntero a la clave, el `int`, 4 bytes de relleno y el puntero `sig`.
6. `int mas_larga(struct entrada *tabla[]) { int maximo = 0; for (int i = 0; i < CUBETAS; i++) { int largo = 0; for (struct entrada *e = tabla[i]; e != NULL; e = e->sig) largo++; if (largo > maximo) maximo = largo; } return maximo; }`. Con el texto, 2: «cielo» y «mar». Con los anagramas y djb2, también 2: «roma» y «ramo». Con `suma` serían 4.

::::{div}
:class: afondo
7. `esta` y `borra` comprueban `tabla[i] != BORRADO` antes del `strcmp`, e `inserta` para también en una casilla `BORRADO`. Ahora «agua» se encuentra y «sal» no, y «casa», que cae en la 5 ocupada por «sol», se queda en la 6, la de la lápida. La marca se reconoce por su dirección, no por su contenido. La solución completa está en [`comprobaciones/14-hash-g.c`](https://github.com/achanesespigares/c-acinstitut/blob/main/comprobaciones/14-hash-g.c), en el repositorio del libro.
8. Escribe `cielo 2`, `cielo 3`, `cielo 1` y `cielo 2`: todas las entradas guardan la misma dirección, la de `palabra`, que en cada vuelta tiene otra palabra. Al final todas dicen «cielo». Y «cielo» no llega a insertarse: al buscarlo en la cubeta 1, la entrada de «mar» ya decía «cielo», y `cuenta` le sumó uno. Con `e->clave = strdup(palabra);` cada entrada tiene su copia en el montón, y `vacia` tiene que liberarla antes que la entrada. `strdup` es de la biblioteca estándar desde C23, en `<string.h>`. La solución está en [`comprobaciones/14-hash-h.c`](https://github.com/achanesespigares/c-acinstitut/blob/main/comprobaciones/14-hash-h.c).
::::
