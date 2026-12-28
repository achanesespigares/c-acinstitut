---
title: "Proyecto: escribir tu propio malloc"
subtitle: Un montón hecho a mano, con cabeceras, huecos y una lista
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

Desde el capítulo 10, cada programa que necesitaba memoria se la pedía a `malloc`, y la devolvía con `free`. El capítulo 20 se asomó por dentro: delante de cada bloque había una cabecera con su tamaño, y los bloques liberados iban a parar a una lista, la tcache. El programa del *Quijote*, en el capítulo 26, llamó a `malloc` más de 45 000 veces.

Pero `malloc` no es magia: es una función de C, escrita en C, que forma parte de la biblioteca. Este último proyecto escribe una, desde cero, y al final la pone a trabajar en el programa del *Quijote*.

## La pregunta

¿De dónde sale la memoria que devuelve `malloc`? ¿Cómo sabe `free` cuánto mide el bloque que le dan, si solo recibe una dirección? ¿Qué hace con él para poder volver a usarlo? ¿Y por qué a veces hay memoria libre de sobra y aun así no cabe un bloque?

## La idea

Un asignador de memoria es un administrador. Tiene un trozo grande de memoria, el **montón**, y lo reparte en bloques a quien se los pide. Aquí el montón será un array global, como los del capítulo 17: al empezar el programa ya está ahí, entero y sin repartir.

Para repartirlo bien hacen falta cuatro ideas:

1. **Una cabecera** delante de cada bloque, con su tamaño. Así `free` sabe cuánto mide un bloque solo con su dirección: la cabecera está justo antes.
2. **Una lista de libres**, que enlaza los trozos del montón que nadie usa. `malloc` busca en ella un trozo donde quepa lo que le piden, y `free` le devuelve los bloques.
3. **Partir y juntar.** Si el trozo libre es más grande de lo que hace falta, se parte, y lo que sobra sigue libre. Cuando se libera un bloque que está pegado a otro trozo libre, se juntan en uno más grande.
4. **Alinear.** Un `malloc` tiene que devolver direcciones donde quepa cualquier tipo: en x86-64, múltiplos de 16, lo que mide `alignof(max_align_t)` (capítulo 9).

Es la misma idea que usa el `malloc` de glibc, en pequeño. La forma de este asignador, con el montón partido en unidades del tamaño de una cabecera y una lista ordenada por direcciones, viene del que escribieron Kernighan y Ritchie en *El lenguaje de programación C*.

## Construcción

El primer apartado empieza con el asignador más sencillo posible, uno que no sabe liberar. El segundo le pone cabeceras y una lista, y el tercero enseña qué pasa cuando el montón se llena de huecos. El cuarto y el quinto lo vigilan y lo prueban con las herramientas de la parte V. El sexto, A fondo, lo llama `malloc` de verdad y lo pone a trabajar en el programa del *Quijote*.

### 1 · Un montón que solo crece

:::{tip} Predice
El montón tiene 64 bytes, y cada bloque se redondea a un múltiplo de 16. Se piden 12, 6 y 8 bytes. ¿Cabrán después 32 más?
:::

```c
#include <stdio.h>
#include <stddef.h>
#include <string.h>

#define TAM 64

alignas(max_align_t) static unsigned int monton[TAM / 4];
static size_t cima = 0;

void *mi_malloc(size_t n) {
    n = (n + 15) & ~(size_t) 15;
    void *p = NULL;
    if (n <= TAM - cima) {
        p = (char *) monton + cima;
        cima += n;
    }
    return p;
}

void mi_free(void *p) {
    (void) p;
}

int main(void) {
    int *a = mi_malloc(3 * sizeof(int));
    a[0] = 10;
    a[1] = 20;
    a[2] = 30;
    char *s = mi_malloc(6);
    strcpy(s, "hola");
    double *d = mi_malloc(sizeof(double));
    *d = 2.5;
    mi_free(a);
    int *b = mi_malloc(32);
    printf("%s %.1f, y 32 bytes más: %s\n", s, *d, b == NULL ? "NULL" : "sí");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/27-tu-malloc-1.json","config":{"etiqueta":"cima","idea":"mi_malloc devuelve la dirección de la cima, y la sube. Los 12, 6 y 8 bytes ocupan 16 cada uno: la cima llega a 48, y 32 bytes más ya no caben. mi_free no hace nada.","titulo":"Un montón de 64 bytes"}}
```

El montón es un array de 64 bytes, `monton`, y `cima` dice cuántos se han repartido ya. `mi_malloc` redondea lo que le piden hacia arriba, hasta un múltiplo de 16, con la máscara del ejercicio 6 del capítulo 18: suma 15 y apaga los 4 bits de abajo. Si cabe, devuelve la dirección de la cima y la sube; si no, devuelve `NULL`. No hay más.

`alignas(max_align_t)` hace que el array empiece en una dirección múltiplo de 16. Como cada bloque mide un múltiplo de 16, todos empiezan también en un múltiplo de 16, y en ellos cabe cualquier tipo: un `int`, un `double`, un puntero. Por eso los 12 bytes de `a` ocupan 16, y los 6 de `s`, otros 16.

El array es de `unsigned int` y no de `char` para que el visualizador lo enseñe como números, de 4 bytes en 4 bytes. Los tres `int` de `a` caen justo en `monton[0]`, `monton[1]` y `monton[2]`: 10, 20 y 30. Lo demás no son `int`. `"hola"` hace que `monton[4]` valga 1 634 496 360: son los bytes `68 6f 6c 61`, las letras `h`, `o`, `l` y `a`, leídos como un número. Y el `2.5` de `d` ocupa `monton[8]` y `monton[9]`, que pasan a valer 0 y 1 074 003 968. Es el mismo montón de bytes, visto con otro tipo (capítulo 9).

Después de tres bloques, la cima está en 48, y los 32 bytes de `b` no caben en los 16 que quedan: `mi_malloc` devuelve `NULL`. Y `mi_free(a)` no ha servido de nada: esta `mi_free` no sabe cuánto medía `a`, ni tiene dónde apuntar que esos 16 bytes vuelven a estar libres.

Este asignador, que solo sube una cima, existe de verdad: se llama **de arena**. Es rapidísimo, y sirve cuando todo se libera a la vez al final, por ejemplo al acabar de procesar una petición. Pero un `malloc` de uso general tiene que poder reutilizar lo que se libera.

### 2 · Cabeceras y una lista de libres

:::{tip} Predice
Se reservan `a`, 12 bytes, y `s`, 6. Se libera `a` y se piden 4 bytes. ¿Dónde caerán?
:::

```c
#include <stdio.h>
#include <stddef.h>
#include <string.h>

#define UNIDADES 8

struct unidad {
    struct unidad *sig;
    size_t tam;
};

alignas(max_align_t) static struct unidad monton[UNIDADES] = {{NULL, UNIDADES}};
static struct unidad *libres = monton;

void *mi_malloc(size_t n) {
    size_t u = (n + sizeof(struct unidad) - 1) / sizeof(struct unidad) + 1;
    struct unidad **antes = &libres;
    for (struct unidad *b = libres; b != NULL; b = b->sig) {
        if (b->tam >= u) {
            if (b->tam > u) {
                struct unidad *resto = b + u;
                resto->tam = b->tam - u;
                resto->sig = b->sig;
                *antes = resto;
            } else
                *antes = b->sig;
            b->tam = u;
            b->sig = NULL;
            return b + 1;
        }
        antes = &b->sig;
    }
    return NULL;
}

void mi_free(void *p) {
    if (p == NULL)
        return;
    struct unidad *b = (struct unidad *) p - 1;
    struct unidad *ant = NULL, *sig = libres;
    while (sig != NULL && sig < b) {
        ant = sig;
        sig = sig->sig;
    }
    b->sig = sig;
    if (sig != NULL && b + b->tam == sig) {
        b->tam += sig->tam;
        b->sig = sig->sig;
    }
    if (ant != NULL && ant + ant->tam == b) {
        ant->tam += b->tam;
        ant->sig = b->sig;
    } else if (ant != NULL)
        ant->sig = b;
    else
        libres = b;
}

int main(void) {
    int *a = mi_malloc(3 * sizeof(int));
    a[0] = 10;
    a[1] = 20;
    a[2] = 30;
    char *s = mi_malloc(6);
    strcpy(s, "hola");
    mi_free(a);
    int *c = mi_malloc(sizeof(int));
    *c = 7;
    printf("%d %s, c en la unidad %td\n", *c, s, (struct unidad *) c - monton);
    mi_free(s);
    mi_free(c);
    printf("libres: %zu unidades\n", libres->tam);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/27-tu-malloc-2.json","config":{"etiqueta":"lista","idea":"Cada bloque lleva delante una unidad de cabecera con su tamaño. libres apunta al primer trozo libre, y cada trozo libre apunta al siguiente con sig. Los 4 bytes caen en el hueco que dejó a, y al liberarlo todo, los trozos se juntan otra vez en uno de 8 unidades.","titulo":"Partir, reutilizar, juntar"}}
```

Ahora el montón es un array de **unidades** de 16 bytes, `struct unidad`, y la unidad es también la cabecera: un puntero, `sig`, y un tamaño, `tam`, contado en unidades y con la cabecera incluida. Al principio, todo el montón es un solo trozo libre de 8 unidades: `monton[0]` vale `{NULL, 8}`, y `libres`, la lista de trozos libres, apunta a él. Como tienen valor inicial, los dos están en `.data` (capítulo 17). Igual que la tcache del capítulo 20, la lista no necesita memoria aparte: cada trozo libre guarda en su cabecera, en `sig`, la dirección del siguiente.

`mi_malloc(12)` calcula cuántas unidades necesita: una para los 12 bytes, redondeando hacia arriba, y otra para la cabecera. Son 2. Recorre la lista y se queda con el **primer** trozo donde caben, el de 8. Como sobra, lo **parte**: las unidades 0 y 1 son el bloque, y lo que queda, desde la unidad 2, es un trozo libre de 6, que ocupa su sitio en la lista. Devuelve `b + 1`, la unidad que va detrás de la cabecera: con la aritmética de punteros del capítulo 7, son 16 bytes más allá. Por eso `a` apunta a `monton[1]`.

`mi_free(a)` hace la cuenta al revés: `(struct unidad *) p - 1` es la cabecera, y en ella está el tamaño. La lista de libres va **ordenada por direcciones**, así que `mi_free` la recorre hasta encontrar el sitio del bloque, entre `ant` y `sig`, y lo mete ahí. Después mira a los dos lados: si el bloque acaba justo donde empieza `sig`, o empieza justo donde acaba `ant`, los **junta** en uno.

Con `a` liberado, la lista tiene dos trozos: el de `a`, de 2 unidades, y el de detrás de `s`, de 4. `mi_malloc(4)` necesita 2, y el primer trozo de la lista ya le sirve: `c` cae en la unidad 1, donde estaba `a`. Fíjate en esa unidad en la memoria: el visualizador la enseña como una cabecera, pero no lo es. Son los `int` de `a` y de `c`, leídos como si fueran `sig` y `tam`.

Al final, `mi_free(s)` junta el bloque de `s` con el trozo de 4 que tenía detrás, y `mi_free(c)` junta el suyo con ese de 6. La lista vuelve a tener un solo trozo de 8 unidades, como al principio.

### 3 · Huecos que no sirven

:::{tip} Predice
El montón está lleno con cuatro bloques de 2 unidades. Se liberan el primero y el tercero: quedan 4 unidades libres. ¿Cabe un bloque de 40 bytes, que necesita 4?
:::

```c
#include <stdio.h>
#include <stddef.h>

#define UNIDADES 8

struct unidad {
    struct unidad *sig;
    size_t tam;
};

alignas(max_align_t) static struct unidad monton[UNIDADES] = {{NULL, UNIDADES}};
static struct unidad *libres = monton;

void *mi_malloc(size_t n) {
    size_t u = (n + sizeof(struct unidad) - 1) / sizeof(struct unidad) + 1;
    struct unidad **antes = &libres;
    for (struct unidad *b = libres; b != NULL; b = b->sig) {
        if (b->tam >= u) {
            if (b->tam > u) {
                struct unidad *resto = b + u;
                resto->tam = b->tam - u;
                resto->sig = b->sig;
                *antes = resto;
            } else
                *antes = b->sig;
            b->tam = u;
            b->sig = NULL;
            return b + 1;
        }
        antes = &b->sig;
    }
    return NULL;
}

void mi_free(void *p) {
    if (p == NULL)
        return;
    struct unidad *b = (struct unidad *) p - 1;
    struct unidad *ant = NULL, *sig = libres;
    while (sig != NULL && sig < b) {
        ant = sig;
        sig = sig->sig;
    }
    b->sig = sig;
    if (sig != NULL && b + b->tam == sig) {
        b->tam += sig->tam;
        b->sig = sig->sig;
    }
    if (ant != NULL && ant + ant->tam == b) {
        ant->tam += b->tam;
        ant->sig = b->sig;
    } else if (ant != NULL)
        ant->sig = b;
    else
        libres = b;
}

size_t cuenta_libres(void) {
    size_t n = 0;
    for (struct unidad *b = libres; b != NULL; b = b->sig)
        n += b->tam;
    return n;
}

int main(void) {
    char *a = mi_malloc(16);
    char *b = mi_malloc(16);
    char *c = mi_malloc(16);
    char *d = mi_malloc(16);
    mi_free(a);
    mi_free(c);
    printf("%zu unidades libres\n", cuenta_libres());
    char *e = mi_malloc(40);
    printf("40 bytes: %s\n", e == NULL ? "NULL" : "sí");
    mi_free(b);
    e = mi_malloc(40);
    printf("40 bytes: %s\n", e == NULL ? "NULL" : "sí");
    mi_free(d);
    mi_free(e);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/27-tu-malloc-3.json","config":{"etiqueta":"huecos","idea":"Hay 4 unidades libres, pero son dos huecos de 2, separados por b. mi_malloc(40) necesita 4 seguidas y devuelve NULL. Al liberar b, los tres trozos se juntan en uno de 6, y entonces sí cabe.","titulo":"Memoria libre que no se puede usar"}}
```

Los cuatro bloques llenan el montón, y la lista de libres se queda vacía: `libres` vale `NULL`. Al liberar `a` y `c` quedan dos huecos de 2 unidades, separados por `b`. Hay 4 unidades libres, pero no 4 **seguidas**, y un bloque no se puede partir en dos sitios: `mi_malloc(40)` devuelve `NULL`.

Esto se llama **fragmentación**: hay memoria libre, pero en trozos demasiado pequeños. Al liberar `b`, `mi_free` lo junta con el hueco de delante y con el de detrás, en un solo trozo de 6 unidades, y ahora `mi_malloc(40)` sí encuentra sitio, al principio.

Por eso hay que juntar los trozos libres. Sin juntarlos, un montón que se ha usado un rato acabaría lleno de huecos pequeños, y no cabría nada grande aunque casi todo estuviera libre. La lista ordenada por direcciones lo hace fácil: dos trozos que están pegados en memoria están también seguidos en la lista.

### 4 · Cuando el error está dentro

:::{tip} Predice
`nombre` tiene 8 bytes, y se le copia una cadena de 26. ¿Encontrará el error ASan? ¿Y Valgrind?
:::

```c
#include <stdio.h>
#include <stddef.h>
#include <string.h>

#define UNIDADES 8

struct unidad {
    struct unidad *sig;
    size_t tam;
};

alignas(max_align_t) static struct unidad monton[UNIDADES] = {{NULL, UNIDADES}};
static struct unidad *libres = monton;

void *mi_malloc(size_t n) {
    size_t u = (n + sizeof(struct unidad) - 1) / sizeof(struct unidad) + 1;
    struct unidad **antes = &libres;
    for (struct unidad *b = libres; b != NULL; b = b->sig) {
        if (b->tam >= u) {
            if (b->tam > u) {
                struct unidad *resto = b + u;
                resto->tam = b->tam - u;
                resto->sig = b->sig;
                *antes = resto;
            } else
                *antes = b->sig;
            b->tam = u;
            b->sig = NULL;
            return b + 1;
        }
        antes = &b->sig;
    }
    return NULL;
}

void mi_free(void *p) {
    if (p == NULL)
        return;
    struct unidad *b = (struct unidad *) p - 1;
    struct unidad *ant = NULL, *sig = libres;
    while (sig != NULL && sig < b) {
        ant = sig;
        sig = sig->sig;
    }
    b->sig = sig;
    if (sig != NULL && b + b->tam == sig) {
        b->tam += sig->tam;
        b->sig = sig->sig;
    }
    if (ant != NULL && ant + ant->tam == b) {
        ant->tam += b->tam;
        ant->sig = b->sig;
    } else if (ant != NULL)
        ant->sig = b;
    else
        libres = b;
}

size_t cuenta_libres(void) {
    size_t n = 0;
    for (struct unidad *b = libres; b != NULL; b = b->sig)
        n += b->tam;
    return n;
}

int main(void) {
    char *nombre = mi_malloc(8);
    int *notas = mi_malloc(2 * sizeof(int));
    notas[0] = 7;
    notas[1] = 9;
    strcpy(nombre, "Maximiliano de la Fuentes");
    printf("%s: %d y %d\n", nombre, notas[0], notas[1]);
    mi_free(notas);
    mi_free(nombre);
    printf("libres: %zu unidades de %d\n", cuenta_libres(), UNIDADES);
    char *mucho = mi_malloc(100);
    printf("mi_malloc(100): %s\n", mucho != NULL ? "concedido" : "NULL");
    return 0;
}
```

```{anywidget} ../widgets/vigilancia.mjs
{"archivo":"datos/vigilancia/27-tu-malloc-4.json","config":{"etiqueta":"cabeceras","idea":"strcpy escribe 26 bytes en un bloque de 16 y pisa la cabecera de notas: su tamaño pasa de 2 a 115. Ni ASan ni Valgrind lo ven, porque todo pasa dentro del array. ASan solo avisa después, cuando mi_malloc ya escribe fuera de él.","titulo":"Un montón de 8 unidades con 121 libres","ejecuciones":["sin","asan","valgrind"],"notas":{"sin":"El programa termina bien, y lo que escribe no tiene sentido: 121 unidades libres en un montón de 8, y 100 bytes concedidos en un montón de 128.","asan":"El error de verdad pasó en la línea 71, con <code>strcpy</code>. ASan avisa mucho después, en <code>mi_malloc</code>, cuando el montón ya estaba roto.","valgrind":"Valgrind no comprueba los arrays globales (capítulo 23), y no sabe nada de <code>mi_malloc</code>: para él, no ha pasado nada."}}}
```

`mi_malloc(8)` da a `nombre` 2 unidades: la cabecera y 16 bytes. Pero `"Maximiliano de la Fuentes"` son 25 letras y el `'\0'`, 26 bytes. Los 10 que sobran caen en la unidad siguiente, que es la **cabecera** de `notas`: 8 bytes van a su `sig`, y la `s` cae en el primer byte de su `tam`, que pasa de 2 a 115, el código de la `s`.

Nada falla todavía: el nombre y las notas se escriben bien. Pero el montón está roto. `mi_free(notas)` mete en la lista un trozo de 115 unidades, y `mi_free(nombre)` lo junta con el suyo, de 2: según la lista, con las 4 que seguían libres, hay 121 unidades libres en un montón de 8. `mi_malloc(100)`, que necesita 8, encuentra sitio de sobra, parte el trozo, y escribe la cabecera del resto en la unidad 8, fuera del array.

ASan y Valgrind encontraban este error en el capítulo 23, con el `malloc` de glibc. Aquí no lo ven, porque traen su propio `malloc` y vigilan sus bloques, no los de `mi_malloc`. Para ellos, `monton` es un array de 128 bytes, y `strcpy` escribe dentro de él: es correcto. ASan solo avisa cuando `mi_malloc` escribe **fuera** del array, un `global-buffer-overflow` 8 bytes después de `monton`, en la línea que parte el trozo. Es el síntoma, lejos de la causa. Valgrind no ve ni eso, porque no comprueba los arrays globales.

Un asignador propio es responsable de sus errores. Se le puede contar a ASan qué partes del montón no se deben tocar (ejercicio 7), pero lo más seguro es probarlo mucho.

### 5 · Probar el asignador

:::{tip} Predice
Las pruebas comprueban que los bloques están alineados, que no se pisan, que se reutiliza lo liberado y que al final se recuperan todas las unidades. ¿Qué líneas quedarán sin ejecutar?
:::

```c
#include <stdio.h>
#include <stddef.h>
#include <stdint.h>
#include <string.h>

#define UNIDADES 16

struct unidad {
    struct unidad *sig;
    size_t tam;
};

alignas(max_align_t) static struct unidad monton[UNIDADES] = {{NULL, UNIDADES}};
static struct unidad *libres = monton;

void *mi_malloc(size_t n) {
    size_t u = (n + sizeof(struct unidad) - 1) / sizeof(struct unidad) + 1;
    struct unidad **antes = &libres;
    for (struct unidad *b = libres; b != NULL; b = b->sig) {
        if (b->tam >= u) {
            if (b->tam > u) {
                struct unidad *resto = b + u;
                resto->tam = b->tam - u;
                resto->sig = b->sig;
                *antes = resto;
            } else
                *antes = b->sig;
            b->tam = u;
            b->sig = NULL;
            return b + 1;
        }
        antes = &b->sig;
    }
    return NULL;
}

void mi_free(void *p) {
    if (p == NULL)
        return;
    struct unidad *b = (struct unidad *) p - 1;
    struct unidad *ant = NULL, *sig = libres;
    while (sig != NULL && sig < b) {
        ant = sig;
        sig = sig->sig;
    }
    b->sig = sig;
    if (sig != NULL && b + b->tam == sig) {
        b->tam += sig->tam;
        b->sig = sig->sig;
    }
    if (ant != NULL && ant + ant->tam == b) {
        ant->tam += b->tam;
        ant->sig = b->sig;
    } else if (ant != NULL)
        ant->sig = b;
    else
        libres = b;
}

void *mi_realloc(void *p, size_t n) {
    if (p == NULL)
        return mi_malloc(n);
    struct unidad *b = (struct unidad *) p - 1;
    size_t cabe = (b->tam - 1) * sizeof(struct unidad);
    if (n <= cabe)
        return p;
    void *q = mi_malloc(n);
    if (q != NULL) {
        memcpy(q, p, cabe);
        mi_free(p);
    }
    return q;
}

size_t cuenta_libres(void) {
    size_t n = 0;
    for (struct unidad *b = libres; b != NULL; b = b->sig)
        n += b->tam;
    return n;
}

static int fallos = 0;

static void comprueba(int ok, const char *que) {
    printf("%s %s\n", ok ? "ok    " : "FALLA ", que);
    if (!ok)
        fallos++;
}

#define COMPRUEBA(e) comprueba((e), #e)

int main(void) {
    char *a = mi_malloc(10);
    char *b = mi_malloc(10);
    COMPRUEBA(a != NULL && b != NULL);
    COMPRUEBA((uintptr_t) a % alignof(max_align_t) == 0);
    COMPRUEBA(b - a >= 10);
    uintptr_t donde = (uintptr_t) a;
    mi_free(a);
    char *c = mi_malloc(10);
    COMPRUEBA((uintptr_t) c == donde);
    COMPRUEBA(mi_malloc(300) == NULL);
    strcpy(b, "hola");
    char *d = mi_realloc(b, 40);
    COMPRUEBA(d != NULL && strcmp(d, "hola") == 0);
    COMPRUEBA(mi_realloc(d, 8) == d);
    mi_free(c);
    mi_free(d);
    COMPRUEBA(cuenta_libres() == UNIDADES);
    mi_free(NULL);
    COMPRUEBA(cuenta_libres() == UNIDADES);
    printf("%d fallos\n", fallos);
    return fallos != 0;
}
```

```{anywidget} ../widgets/pruebas.mjs
{"archivo":"datos/pruebas/27-tu-malloc-5.json","config":{"etiqueta":"pruebas","idea":"Nueve pruebas, una por cada promesa del asignador: alinear, no pisar, reutilizar, decir NULL si no cabe, conservar el contenido en mi_realloc y recuperar todas las unidades al final. Pasan, también con los sanitizers.","titulo":"Lo que promete un malloc","ejecuciones":[{"nombre":"Pruebas"},{"nombre":"Con sanitizers","opciones":["-fsanitize=address,undefined"]}]}}
```

Un `malloc` hace pocas promesas, pero hay que cumplirlas todas. El bloque está alineado a 16, `alignof(max_align_t)`. Dos bloques vivos no se pisan. Lo que se libera se vuelve a usar. Si no hay sitio, devuelve `NULL`. Y `mi_realloc` conserva lo que había en el bloque: si el bloque nuevo cabe en el viejo, lo deja donde está; si no, reserva otro, copia y libera el viejo.

Hay dos pruebas que miran por dentro. `cuenta_libres` suma los trozos de la lista, y al final, con todo liberado, tienen que ser las 16 unidades. Pero si `mi_free` no juntara los trozos, la suma saldría igual, y estas pruebas no lo notarían. Haría falta una más, que pidiera al final un bloque grande: `COMPRUEBA(mi_malloc(240) != NULL)`. Y para comprobar que `c` cae donde estaba `a`, se guarda antes la dirección como número, en `donde`: después de `mi_free(a)`, el valor de `a` ya no se puede usar, ni siquiera para compararlo.

Pasan todas, también con ASan y UBSan, que aquí vigilan poco: todo pasa dentro de `monton`. gcov dice que quedan tres líneas sin ejecutar: la 87, que solo se usa cuando una prueba falla, y dos casos que ninguna prueba ha visitado, la 55 y la 62 (ejercicio 6).

::::{div}
:class: afondo
### 6 · Tu malloc en el Quijote

:::{tip} Predice
El programa del *Quijote* hace más de 45 000 reservas, y las libera todas al final. ¿Irá más rápido o más lento con este asignador que con el de glibc? ¿Cuánto?
:::

```c
#ifndef GLIBC
#include <stdckdint.h>
#include <stddef.h>
#include <string.h>

#define UNIDADES (1 << 20)

struct unidad {
    struct unidad *sig;
    size_t tam;
};

alignas(max_align_t) static struct unidad monton[UNIDADES];
static struct unidad *libres = NULL;
static bool empezado = false;

void *malloc(size_t n) {
    if (!empezado) {
        monton[0].tam = UNIDADES;
        libres = monton;
        empezado = true;
    }
    size_t u = (n + sizeof(struct unidad) - 1) / sizeof(struct unidad) + 1;
    struct unidad **antes = &libres;
    for (struct unidad *b = libres; b != NULL; b = b->sig) {
        if (b->tam >= u) {
            if (b->tam > u) {
                struct unidad *resto = b + u;
                resto->tam = b->tam - u;
                resto->sig = b->sig;
                *antes = resto;
            } else
                *antes = b->sig;
            b->tam = u;
            b->sig = NULL;
            return b + 1;
        }
        antes = &b->sig;
    }
    return NULL;
}

void free(void *p) {
    if (p == NULL)
        return;
    struct unidad *b = (struct unidad *) p - 1;
    struct unidad *ant = NULL, *sig = libres;
    while (sig != NULL && sig < b) {
        ant = sig;
        sig = sig->sig;
    }
    b->sig = sig;
    if (sig != NULL && b + b->tam == sig) {
        b->tam += sig->tam;
        b->sig = sig->sig;
    }
    if (ant != NULL && ant + ant->tam == b) {
        ant->tam += b->tam;
        ant->sig = b->sig;
    } else if (ant != NULL)
        ant->sig = b;
    else
        libres = b;
}

void *calloc(size_t n, size_t tam) {
    size_t total;
    if (ckd_mul(&total, n, tam))
        return NULL;
    void *p = malloc(total);
    if (p != NULL)
        memset(p, 0, total);
    return p;
}

void *realloc(void *p, size_t n) {
    if (p == NULL)
        return malloc(n);
    struct unidad *b = (struct unidad *) p - 1;
    size_t cabe = (b->tam - 1) * sizeof(struct unidad);
    if (n <= cabe)
        return p;
    void *q = malloc(n);
    if (q != NULL) {
        memcpy(q, p, cabe);
        free(p);
    }
    return q;
}
#endif
```

```{anywidget} ../widgets/rendimiento.mjs
{"archivo":"datos/rendimiento/27-tu-malloc-6.json","config":{"etiqueta":"free","idea":"El programa del Quijote da lo mismo con este malloc, pero tarda varias veces más. Casi todo el tiempo se va en free, recorriendo la lista de libres para encontrar el sitio de cada bloque: la lista es enlazada, y cada paso falla en la caché.","titulo":"Tu malloc contra el de glibc","todo":true,"lineas":[48,50],"ejecuciones":[{"nombre":"Tu malloc","opciones":["palabras.c"]},{"nombre":"El de glibc","opciones":["palabras.c","-DGLIBC"]}],"notas":{"1":"La línea 50 avanza por la lista unos 87 millones de veces, y falla en la caché casi siempre: los trozos libres están repartidos por más de 2 MiB, y en la L1 solo caben 32 KiB.","2":"Con <code>-DGLIBC</code>, este archivo queda vacío, y el programa usa el <code>malloc</code> de siempre."}}}
```

Esta vez las funciones no se llaman `mi_malloc` y `mi_free`: se llaman `malloc`, `free`, `calloc` y `realloc`. glibc lo permite. Su manual dice que, para cambiar su `malloc` por otro, basta con dar esas cuatro funciones, y que en un programa que usa la biblioteca dinámica las del programa sustituyen a las suyas en todas partes, también dentro de la propia biblioteca. Así, las usa todo el programa: el código de `palabras.c`, que es el programa del apartado 4 del capítulo 26 con una medida de tiempo al final, y también `fopen`, `printf` o `strdup`, que reservan memoria por dentro.

El asignador está en un archivo aparte, y GCC lo compila y lo enlaza con `palabras.c`, como `doble.c` en el apartado 5 del capítulo 17. No le hace falta un `.h` propio: sus funciones se llaman como las de `<stdlib.h>`, y las declaraciones de ese archivo les sirven.

El montón es ahora de 16 MiB, 1 048 576 unidades. Con un valor inicial, el array estaría en `.data`, y el ejecutable pesaría 16 MB: por eso no lo lleva, está en `.bss`, y la primera llamada a `malloc` lo prepara. `calloc` usa `ckd_mul`, de C23 (`<stdckdint.h>`), que multiplica y dice si el resultado no cabe: si alguien pide tantos elementos que su tamaño se sale de `size_t`, devuelve `NULL` en vez de reservar un bloque demasiado pequeño.

El programa escribe exactamente lo mismo con los dos `malloc`: el asignador funciona. Pero tarda varias veces más, y Cachegrind dice por qué. Tres de cada cuatro instrucciones de todo el programa están en `free`, en las tres líneas que recorren la lista de libres buscando el sitio de cada bloque. Al final, `vacia` libera las 22 943 palabras en el orden de la tabla, que no es el de las direcciones, y la lista se llena de huecos sueltos: cada `free` la recorre desde el principio. Son unos 87 millones de pasos, y cada uno lee la cabecera de otro trozo, en otra línea de caché: es la lista enlazada del capítulo 25, y casi cada paso falla en la caché.

El `malloc` de glibc no recorre nada al liberar: deja el bloque en la tcache, una lista por tamaño, y lo saca de ahí en la siguiente reserva del mismo tamaño (capítulo 20). Es más rápido, a cambio de no juntar enseguida. Un `free` que no recorre la lista es fácil de escribir (ejercicio 8), y cambia lo que se pierde.

### 7 · El malloc de verdad

El `malloc` de glibc hace lo mismo que el de este capítulo, con muchas más piezas. Cada trozo lleva una cabecera con su tamaño, y en los bits bajos del tamaño, que siempre valen 0 porque es múltiplo de 16, guarda banderas como la `P` del capítulo 20. Los trozos libres no están en una sola lista, sino en varias según su tamaño, como la tcache, para no recorrer trozos que no sirven. El montón crece cuando hace falta, pidiéndole más memoria al sistema con `sbrk`, y los bloques de más de 128 KiB los pide aparte con `mmap`, según su página del manual.

Además, el de glibc tiene que funcionar con varios hilos a la vez. Si dos hilos llamaran a la vez a este `mi_malloc`, los dos podrían quedarse con el mismo trozo: la lista es una variable global, sin protección. glibc protege sus estructuras con cerrojos, y si los hilos se estorban, crea más **arenas**, cada una con su propio montón y sus cerrojos, para que no se esperen unos a otros.

Su manual explica también cómo reemplazarlo. Además de las cuatro funciones de este capítulo, un reemplazo completo debería dar `aligned_alloc`, `posix_memalign`, `malloc_usable_size` y alguna más; tiene que devolver direcciones alineadas a `alignof(max_align_t)`, y su `free` no debe cambiar `errno`. Y no hace falta recompilar el programa: con `LD_PRELOAD`, el asignador puede estar en una biblioteca que se carga antes que la de C. Así se usan asignadores como jemalloc o mimalloc en programas que ya existen.

Las herramientas del capítulo 23 hacen lo mismo. ASan trae su propio `malloc`, que deja zonas prohibidas alrededor de cada bloque, y el manual de Memcheck dice que intercepta las llamadas a `malloc`, `calloc`, `realloc` y `free`. Por eso no veían los errores de `mi_malloc`. Las dos herramientas tienen formas de contarles cómo funciona un asignador propio: en ASan, `ASAN_POISON_MEMORY_REGION` marca una zona como prohibida (ejercicio 7), y en Valgrind, peticiones como `VALGRIND_MALLOCLIKE_BLOCK`.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Quién reparte la memoria | `malloc`, o el tuyo si lo llamas `malloc` | pymalloc, para los objetos de 512 bytes o menos; los mayores, el `malloc` del sistema | El asignador global: el del sistema, o el que se marque con `#[global_allocator]` |
| Cómo se cambia | Escribiendo `malloc`, `free`, `calloc` y `realloc` | Con la variable de entorno `PYTHONMALLOC` | Con un tipo que implemente `GlobalAlloc` |
| Para verlo | Cachegrind, gdb | `sys._debugmallocstats()` | Un asignador que cuente las llamadas |

Comprobado con Python 3.13 y Rust 1.97. En Python, `sys._debugmallocstats()` escribe `Small block threshold = 512, in 32 size classes`, y reserva el espacio de los objetos pequeños en arenas de 1 MiB. En Rust, un asignador que envuelve al del sistema y cuenta las llamadas a `alloc` dice que un `Vec` con las cadenas de `0` a `9` hace 11 reservas: una por cadena y una para el `Vec`. Y `dealloc` recibe, además del puntero, el `Layout` con el que se reservó el bloque, con su tamaño: un asignador de Rust no necesita cabeceras para saber cuánto mide.
:::

## Conexiones

- El capítulo 10 enseñó a usar `malloc`, `realloc` y `free`, y el 20, sus cabeceras por dentro.
- El capítulo 9 explicó la alineación, y el 17, dónde van los arrays globales, en `.data` o en `.bss`, y cómo elige el enlazador entre dos funciones con el mismo nombre.
- Las herramientas de la parte V vigilan, prueban y miden el asignador, y el capítulo 25 explica por qué recorrer una lista enlazada es lento.
- El programa del capítulo 26 es el que pone el asignador a trabajar.

## La grieta

Aquí termina el libro, pero queda una grieta, y es la de todo C. En cada capítulo, alguien tenía que acordarse de liberar cada bloque, una vez y solo una, y de no usarlo después. Cuando se olvidaba, pasaba lo de los capítulos 19 y 23: fugas, bloques usados después de liberarlos, montones rotos como el del apartado 4. ¿Y si el lenguaje se encargara de liberar? C++ lo hace con los destructores: cada objeto libera lo suyo al acabar su bloque. Rust va más allá, y el compilador no deja usar un bloque después de liberarlo. Son los siguientes libros de esta colección: [C++](https://cpp.antonychanes.com) y [Rust](https://rust.antonychanes.com).

## Ejercicios

1. **Lo que se desperdicia.** En el apartado 1, escribe `cima` al final de `main`. ¿Cuántos bytes se han pedido, y cuántos se han usado? ¿Cabría `mi_malloc(16)` en vez de `mi_malloc(32)`?

2. **Sin redondear.** Quita la primera línea de `mi_malloc` del apartado 1, la que redondea `n`. ¿En qué dirección cae `d`? Compila con `-fsanitize=undefined`. ¿Qué dice UBSan?

3. **Cuántas unidades.** Con el asignador del apartado 2 y el montón recién empezado, ¿cuántas unidades usa `mi_malloc(n)` para `n` = 1, 16, 17 y 100? ¿Cuál es el bloque más grande que cabe en un montón de 8 unidades? ¿Qué devuelve `mi_malloc(0)`?

4. **El doble free.** En el apartado 2, llama dos veces a `mi_free(c)`. ¿Qué pasa con la lista? Añade a `mi_free` una comprobación que lo detecte: como la lista va ordenada, un bloque ya libre es `sig`, o cae dentro del trozo `ant`. Si lo detecta, que escriba `mi_free: doble free` y llame a `abort`.

5. **mi_calloc.** Escribe `void *mi_calloc(size_t n, size_t tam)`, que reserve `n` elementos de `tam` bytes puestos a cero, con `ckd_mul` como en el apartado 6. ¿Qué devuelve `mi_calloc(SIZE_MAX / 2, 4)`?

6. **Las líneas que faltan.** Añade al apartado 5 las pruebas que hagan pasar por las líneas 55 y 62. ¿Qué caso es cada una? ¿Qué dice gcov ahora?

::::{div}
:class: afondo
7. **Que ASan vigile las cabeceras.** En el apartado 4, incluye `<sanitizer/asan_interface.h>`. Al dar un bloque, marca su cabecera como prohibida con `ASAN_POISON_MEMORY_REGION(b, sizeof *b)`, y en `mi_free`, antes de tocarla, vuelve a permitirla con `ASAN_UNPOISON_MEMORY_REGION`. Compila con ASan. ¿Dónde avisa ahora, y de qué?

8. **Un free que no recorre.** En el apartado 6, cambia `free` para que meta el bloque al principio de la lista, sin recorrerla y sin juntar nada: `b->sig = libres; libres = b;`. ¿Escribe lo mismo el programa del *Quijote*? ¿Cuánto tarda? ¿Qué escribe el programa del apartado 3 con este `free`?
::::

## Solucionario

1. `cima` vale 48: se han pedido 26 bytes (12, 6 y 8) y se han usado 48, porque cada bloque se redondea a 16. Sobran 16, y `mi_malloc(16)` sí cabría.
2. Sin redondear, `a` ocupa los bytes 0 a 11, `s` los 12 a 17, y `d` cae en el byte 18 del montón, que no es múltiplo de 8. UBSan avisa al escribir `*d`, `store to misaligned address … for type 'double', which requires 8 byte alignment`, y otra vez al leerlo en el `printf`. En x86-64 el programa funciona, porque el procesador acepta casi siempre direcciones mal alineadas, pero es comportamiento indefinido (capítulo 19), y en otros procesadores el programa muere. Sin redondear se desperdicia menos: la cima llega a 26, y ahora los 32 bytes de `b` sí caben.
3. 2, 2, 3 y 8 unidades: una por cada 16 bytes, redondeando hacia arriba, y la de la cabecera. `mi_malloc(100)` necesita las 8, todo el montón. El bloque más grande es de 112 bytes, 7 unidades más la cabecera; con 113 ya devuelve `NULL`. `mi_malloc(0)` usa 1 unidad, solo la cabecera, y devuelve la dirección de detrás: un puntero que no es `NULL` pero donde no se puede escribir nada. El estándar deja elegir entre eso y `NULL`.
4. Con todo liberado, la lista tiene un trozo de 8 unidades que empieza en la cabecera de `c`. Al liberarlo otra vez, `sig` es el propio bloque, y `b->sig = sig` lo hace apuntar a sí mismo: la lista se vuelve un círculo, y una búsqueda que no encuentre sitio da vueltas por él sin terminar nunca. Con la comprobación, el programa escribe `mi_free: doble free` y termina con `SIGABRT`:

   ```c
   if (b == sig || (ant != NULL && b < ant + ant->tam)) {
       fprintf(stderr, "mi_free: doble free\n");
       abort();
   }
   ```

   va justo después del bucle `while`. La segunda condición encuentra un bloque que ya se había juntado con el trozo de delante.
5. `mi_calloc(SIZE_MAX / 2, 4)` devuelve `NULL`: `ckd_mul` dice que el producto no cabe en `size_t`. Sin esa comprobación, la multiplicación daría la vuelta y el resultado sería 18 446 744 073 709 551 612. Al redondearlo, la cuenta de `mi_malloc` volvería a dar la vuelta, y saldría una sola unidad, la de la cabecera. Después, `memset` escribiría fuera del montón, y el programa se pararía con `SIGSEGV`.

   ```c
   void *mi_calloc(size_t n, size_t tam) {
       size_t total;
       if (ckd_mul(&total, n, tam))
           return NULL;
       void *p = mi_malloc(total);
       if (p != NULL)
           memset(p, 0, total);
       return p;
   }
   ```
6. La 62 es `mi_realloc(NULL, n)`, que hace lo mismo que `mi_malloc(n)`: `COMPRUEBA(mi_realloc(NULL, 10) != NULL)`. La 55 es un `free` que mete el bloque en la lista detrás de otro trozo libre que no está pegado a él: por ejemplo, reservar tres bloques, `x`, `y` y `z`, y liberar `x` y después `z`. Con las dos pruebas, gcov dice que se ejecuta el 98,84 % de 86 líneas: solo queda la 87, la de las pruebas que fallan.

::::{div}
:class: afondo
7. ASan avisa en la línea de `strcpy`, la causa: `use-after-poison`, `WRITE of size 26`, dentro de la variable global `monton`. La cabecera de `notas` está prohibida, y `strcpy` la pisa. Un asignador que marca así sus cabeceras deja que ASan vigile lo que antes no veía.
8. Escribe exactamente lo mismo, y tarda casi como con el de glibc: `free` ya no recorre nada. A cambio, los trozos libres no se juntan nunca. Al programa del *Quijote* no le importa, porque le sobra montón, pero en el del apartado 3 el segundo `mi_malloc(40)` también devuelve `NULL`: las 6 unidades libres son ahora tres trozos de 2. Los asignadores de verdad combinan las dos cosas: liberan rápido, y juntan los trozos más tarde, cuando hace falta.
::::
