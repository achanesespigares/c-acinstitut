---
title: "Proyecto: contar las palabras de un libro"
subtitle: El Quijote entero, palabra por palabra
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

Las cinco partes del libro han enseñado C por piezas: la memoria, las estructuras de datos, lo que pasa por dentro, y las herramientas para depurar, vigilar, probar y medir. Cada capítulo usaba programas pequeños, hechos para enseñar una sola idea.

Este capítulo es el primer proyecto: un programa de verdad, que junta casi todo lo anterior. Lee un libro entero, el *Quijote*, y dice cuáles son las palabras que más usa Cervantes.

## La pregunta

¿Qué palabras salen más en el *Quijote*, y cuántas veces? Para saberlo hay que leer un archivo de más de 2 MB, partirlo en palabras, contar cada una, ordenarlas y liberar toda la memoria al final. ¿Cómo se hace cada paso en C? ¿Y cómo se sabe que el resultado está bien?

## La idea

El programa hace cinco cosas, una detrás de otra:

1. **Leer** el archivo entero en un bloque del montón (capítulos 10 y 16).
2. **Partir** el texto en palabras, letra a letra.
3. **Contar** cada palabra en una tabla hash que crece cuando se llena (capítulo 14).
4. **Ordenar** las palabras de más a menos veces con `qsort` (capítulo 15), y escribir las diez primeras.
5. **Liberar** todo lo que ha reservado.

Antes de escribir una línea hay que decidir qué es una palabra. Aquí, una palabra es un trozo de letras seguidas, y cualquier otra cosa la corta: un espacio, una coma, un guion o un número. Las letras son las de la `a` a la `z` y las del español: `á`, `é`, `í`, `ó`, `ú`, `ü`, `ñ`, y las demás con tilde que salen en el texto. Además, `Él` y `él` cuentan como la misma palabra: el programa pasa todas las letras a minúsculas.

El mismo proyecto, con las mismas reglas y el mismo libro, está en los libros de Rust, Haskell y Go de esta colección. Todos tienen que escribir exactamente lo mismo.

El texto es `textos/quijote.txt`, que está en el [repositorio de este libro](https://github.com/achanesespigares/c-acinstitut/blob/main/textos/quijote.txt): *El ingenioso hidalgo don Quijote de la Mancha*, de Miguel de Cervantes (1605 y 1615), que es de dominio público. La transcripción es de Joaquín Cuenca Abela y de un voluntario anónimo, y está sacada de [Project Gutenberg](https://www.gutenberg.org/ebooks/2000), sin su licencia ni sus menciones al principio y al final. Son 2 168 288 bytes. Para ejecutar los programas de este capítulo, descárgalo y déjalo junto al programa.

## Construcción

Los tres primeros apartados construyen las piezas con textos cortos, y el visualizador de siempre enseña la memoria paso a paso. El cuarto las junta y lee el libro entero, vigilado por ASan y Valgrind (capítulo 23). El quinto prueba las piezas (capítulo 24), y el sexto, A fondo, mide la tabla con Cachegrind (capítulo 25).

### 1 · Leer un archivo entero

:::{tip} Predice
`lee_todo` empieza con un bloque de 16 bytes y lo duplica cada vez que se llena. El archivo tiene 61 bytes. ¿Cuántas veces llamará a `realloc`? ¿De cuántos bytes será el bloque al final?
:::

```c
#include <stdio.h>
#include <stdlib.h>

#define CAP 16

char *lee_todo(const char *nombre, size_t *tam) {
    FILE *f = fopen(nombre, "rb");
    if (f == NULL)
        return NULL;
    size_t cap = CAP, n = 0, leidos;
    char *t = malloc(cap);
    while (t != NULL && (leidos = fread(t + n, 1, cap - n, f)) > 0) {
        n += leidos;
        if (n == cap) {
            cap *= 2;
            char *mas = realloc(t, cap);
            if (mas == NULL)
                free(t);
            t = mas;
        }
    }
    fclose(f);
    *tam = n;
    return t;
}

int main(void) {
    size_t tam;
    char *texto = lee_todo("mancha.txt", &tam);
    if (texto == NULL)
        return 1;
    printf("%zu bytes: %.*s", tam, (int) tam, texto);
    free(texto);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/26-palabras-1.json","config":{"etiqueta":"realloc","idea":"fread llena el bloque; cuando no cabe más, realloc lo duplica: 16, 32 y 64 bytes. Al final sobran 3, y el texto no lleva \\0: por eso hace falta tam.","titulo":"Leer sin saber cuánto"}}
```

No se sabe de antemano cuánto ocupa el archivo. `lee_todo` empieza con un bloque pequeño, y `fread` lo llena todo lo que puede. Si lo llena entero, puede que quede más archivo: `realloc` duplica el bloque (capítulo 10), y el bucle sigue leyendo donde se había quedado, en `t + n`. Cuando `fread` devuelve 0, el archivo se ha acabado.

Aquí el bloque pasa de 16 a 32 bytes, y de 32 a 64: dos `realloc`, y sobran 3 bytes. La primera vez, el bloque no cabe donde está, y `realloc` lo muda a otro sitio; la segunda, cabe, y se queda. En el programa del libro entero, `CAP` vale 4096: para los 2 168 288 bytes del *Quijote*, el bloque se duplica diez veces, hasta 4 MiB. Duplicar, y no sumar un trozo fijo cada vez, hace que las copias de `realloc` sean pocas aunque el archivo sea grande.

El texto no termina en `'\0'`: no es una cadena, son bytes. Por eso `lee_todo` devuelve también cuántos ha leído, en `*tam`, y `printf` escribe justo esos con `%.*s`.

### 2 · Qué es una letra en UTF-8

:::{tip} Predice
El texto es `"¡Él, SEÑOR!"`. ¿Cuántas palabras saldrán, y cómo?
:::

```c
#include <stdio.h>
#include <string.h>

#define LARGA 64

int letra(const unsigned char *s, size_t i, size_t tam) {
    if ((s[i] >= 'a' && s[i] <= 'z') || (s[i] >= 'A' && s[i] <= 'Z'))
        return 1;
    if (s[i] == 0xC3 && i + 1 < tam && s[i + 1] >= 0x80 && s[i + 1] <= 0xBF &&
        s[i + 1] != 0x97 && s[i + 1] != 0xB7)
        return 2;
    return 0;
}

size_t palabra(const unsigned char *s, size_t tam, size_t *i, char *pal) {
    while (*i < tam && letra(s, *i, tam) == 0)
        (*i)++;
    size_t n = 0;
    int k;
    while (*i < tam && (k = letra(s, *i, tam)) > 0) {
        if (n + k < LARGA) {
            pal[n] = s[*i];
            if (k == 1 && s[*i] <= 'Z')
                pal[n] += 'a' - 'A';
            if (k == 2) {
                pal[n + 1] = s[*i + 1];
                if (s[*i + 1] <= 0x9E)
                    pal[n + 1] += 0x20;
            }
            n += k;
        }
        *i += k;
    }
    pal[n] = '\0';
    return n;
}

int main(void) {
    const char *s = "¡Él, SEÑOR!";
    char pal[LARGA];
    size_t i = 0;
    while (palabra((const unsigned char *) s, strlen(s), &i, pal) > 0)
        printf("%s\n", pal);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/26-palabras-2.json","config":{"etiqueta":"UTF-8","idea":"«É» y «Ñ» ocupan dos bytes cada una, y los dos empiezan por 0xC3. Para pasarlas a minúscula se suma 0x20 al segundo byte, como se suma 32 a una letra de la A a la Z.","titulo":"Dos bytes por letra"}}
```

El texto está en **UTF-8**, la forma más usada de guardar texto. Cada letra de la `a` a la `z` ocupa un byte, el mismo que en ASCII. Las demás ocupan de dos a cuatro bytes: el primero dice cuántos son, y los siguientes empiezan siempre por los bits `10`. Las letras del español con tilde o diéresis, y la `ñ`, son todas de dos bytes, y el primero es `0xC3`: `É` es `0xC3 0x89`, y `Ñ` es `0xC3 0x91`.

Eso es lo que mira `letra`. Si el byte es una letra de la `a` a la `z` o de la `A` a la `Z`, la letra ocupa 1 byte. Si es `0xC3` seguido de un byte de `0x80` a `0xBF`, ocupa 2, salvo dos casos que no son letras: `×` (`0xC3 0x97`) y `÷` (`0xC3 0xB7`). Todo lo demás, 0: `¡` son dos bytes que empiezan por `0xC2`, y la raya `—`, tres que empiezan por `0xE2`.

Pasar a minúsculas también es sumar. Para una letra de la `A` a la `Z`, `'a' - 'A'`, 32. Para una de dos bytes, las mayúsculas tienen el segundo byte entre `0x80` y `0x9E`, y su minúscula está 0x20 más allá: `É`, `0xC3 0x89`, pasa a `é`, `0xC3 0xA9`.

Las palabras de este texto son `él` y `señor`. Estas reglas valen para el *Quijote*, que solo tiene letras de estas: no sirven para el griego o el ruso, por ejemplo (apartado 7).

### 3 · Una tabla hash que crece

:::{tip} Predice
La tabla empieza con 1 cubeta, y se duplica cuando tiene más palabras que cubetas. Con 5 palabras distintas, ¿cuántas cubetas tendrá al final?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CRECE 1

struct entrada {
    char *clave;
    long valor;
    struct entrada *sig;
};

struct tabla {
    struct entrada **cubetas;
    size_t ncubetas;
    size_t n;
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
    size_t nuevas = 2 * t->ncubetas;
    struct entrada **c = calloc(nuevas, sizeof(struct entrada *));
    if (c == NULL)
        exit(1);
    for (size_t i = 0; i < t->ncubetas; i++) {
        struct entrada *e = t->cubetas[i];
        while (e != NULL) {
            struct entrada *sig = e->sig;
            size_t j = hash(e->clave) % nuevas;
            e->sig = c[j];
            c[j] = e;
            e = sig;
        }
    }
    free(t->cubetas);
    t->cubetas = c;
    t->ncubetas = nuevas;
}

void cuenta(struct tabla *t, const char *pal) {
    size_t i = hash(pal) % t->ncubetas;
    for (struct entrada *e = t->cubetas[i]; e != NULL; e = e->sig)
        if (strcmp(e->clave, pal) == 0) {
            e->valor++;
            return;
        }
    struct entrada *e = malloc(sizeof(struct entrada));
    if (e == NULL || (e->clave = strdup(pal)) == NULL)
        exit(1);
    e->valor = 1;
    e->sig = t->cubetas[i];
    t->cubetas[i] = e;
    t->n++;
    if (CRECE && t->n > t->ncubetas)
        crece(t);
}

void vacia(struct tabla *t) {
    for (size_t i = 0; i < t->ncubetas; i++)
        while (t->cubetas[i] != NULL) {
            struct entrada *sig = t->cubetas[i]->sig;
            free(t->cubetas[i]->clave);
            free(t->cubetas[i]);
            t->cubetas[i] = sig;
        }
    free(t->cubetas);
}

int main(void) {
    const char *texto[] = {"el", "sol", "y", "el", "mar", "y", "el", "cielo"};
    struct tabla t = {calloc(1, sizeof(struct entrada *)), 1, 0};
    if (t.cubetas == NULL)
        return 1;
    for (int i = 0; i < 8; i++)
        cuenta(&t, texto[i]);
    printf("%zu cubetas, %zu palabras\n", t.ncubetas, t.n);
    for (size_t i = 0; i < t.ncubetas; i++)
        for (struct entrada *e = t.cubetas[i]; e != NULL; e = e->sig)
            printf("cubeta %zu: %s %ld\n", i, e->clave, e->valor);
    vacia(&t);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/26-palabras-3.json","config":{"etiqueta":"crece","idea":"Cada vez que hay más palabras que cubetas, crece reserva el doble y mueve cada entrada a su nueva cubeta, con el mismo hash. Las entradas no se copian: solo cambian sus punteros.","titulo":"De 1 a 8 cubetas"}}
```

La tabla es la del capítulo 14, con la misma función `hash`, pero ahora su tamaño no es fijo. `struct tabla` guarda el array de cubetas, cuántas hay y cuántas palabras lleva. Cuando hay más palabras que cubetas, `cuenta` llama a `crece`, que reserva el doble de cubetas y mueve a ellas cada entrada. El hash de una palabra no cambia, pero el resto de dividirlo entre el número de cubetas, sí: cada entrada puede caer en otra cubeta.

Aquí la tabla pasa de 1 a 2 cubetas, de 2 a 4 y de 4 a 8. Así hay siempre, de media, como mucho una palabra por cubeta, y buscar una palabra cuesta más o menos lo mismo con 5 palabras que con 20 000.

Hay otra diferencia con el capítulo 14. Allí, la clave apuntaba a la palabra del programa. Aquí, cada palabra se lee en el mismo array, `pal`, que se sobrescribe con la siguiente: la tabla necesita su propia copia. `strdup` reserva un bloque y copia en él la cadena, y ese bloque hay que liberarlo después, en `vacia`. `strdup` es de la biblioteca estándar desde C23.

### 4 · El libro entero, sin fugas

:::{tip} Predice
¿Cuál crees que es la palabra que más sale en el *Quijote*? ¿Encontrarán algo ASan o Valgrind?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CAP 4096
#define LARGA 64
#define INICIAL 1
#define CRECE 1

struct entrada {
    char *clave;
    long valor;
    struct entrada *sig;
};

struct tabla {
    struct entrada **cubetas;
    size_t ncubetas;
    size_t n;
};

char *lee_todo(const char *nombre, size_t *tam) {
    FILE *f = fopen(nombre, "rb");
    if (f == NULL)
        return NULL;
    size_t cap = CAP, n = 0, leidos;
    char *t = malloc(cap);
    while (t != NULL && (leidos = fread(t + n, 1, cap - n, f)) > 0) {
        n += leidos;
        if (n == cap) {
            cap *= 2;
            char *mas = realloc(t, cap);
            if (mas == NULL)
                free(t);
            t = mas;
        }
    }
    fclose(f);
    *tam = n;
    return t;
}

int letra(const unsigned char *s, size_t i, size_t tam) {
    if ((s[i] >= 'a' && s[i] <= 'z') || (s[i] >= 'A' && s[i] <= 'Z'))
        return 1;
    if (s[i] == 0xC3 && i + 1 < tam && s[i + 1] >= 0x80 && s[i + 1] <= 0xBF &&
        s[i + 1] != 0x97 && s[i + 1] != 0xB7)
        return 2;
    return 0;
}

size_t palabra(const unsigned char *s, size_t tam, size_t *i, char *pal) {
    while (*i < tam && letra(s, *i, tam) == 0)
        (*i)++;
    size_t n = 0;
    int k;
    while (*i < tam && (k = letra(s, *i, tam)) > 0) {
        if (n + k < LARGA) {
            pal[n] = s[*i];
            if (k == 1 && s[*i] <= 'Z')
                pal[n] += 'a' - 'A';
            if (k == 2) {
                pal[n + 1] = s[*i + 1];
                if (s[*i + 1] <= 0x9E)
                    pal[n + 1] += 0x20;
            }
            n += k;
        }
        *i += k;
    }
    pal[n] = '\0';
    return n;
}

unsigned long hash(const char *s) {
    unsigned long h = 5381;
    while (*s != '\0') {
        h = h * 33 + (unsigned char) *s;
        s++;
    }
    return h;
}

void crece(struct tabla *t) {
    size_t nuevas = 2 * t->ncubetas;
    struct entrada **c = calloc(nuevas, sizeof(struct entrada *));
    if (c == NULL)
        exit(1);
    for (size_t i = 0; i < t->ncubetas; i++) {
        struct entrada *e = t->cubetas[i];
        while (e != NULL) {
            struct entrada *sig = e->sig;
            size_t j = hash(e->clave) % nuevas;
            e->sig = c[j];
            c[j] = e;
            e = sig;
        }
    }
    free(t->cubetas);
    t->cubetas = c;
    t->ncubetas = nuevas;
}

void cuenta(struct tabla *t, const char *pal) {
    size_t i = hash(pal) % t->ncubetas;
    for (struct entrada *e = t->cubetas[i]; e != NULL; e = e->sig)
        if (strcmp(e->clave, pal) == 0) {
            e->valor++;
            return;
        }
    struct entrada *e = malloc(sizeof(struct entrada));
    if (e == NULL || (e->clave = strdup(pal)) == NULL)
        exit(1);
    e->valor = 1;
    e->sig = t->cubetas[i];
    t->cubetas[i] = e;
    t->n++;
    if (CRECE && t->n > t->ncubetas)
        crece(t);
}

void vacia(struct tabla *t) {
    for (size_t i = 0; i < t->ncubetas; i++)
        while (t->cubetas[i] != NULL) {
            struct entrada *sig = t->cubetas[i]->sig;
            free(t->cubetas[i]->clave);
            free(t->cubetas[i]);
            t->cubetas[i] = sig;
        }
    free(t->cubetas);
}

int compara(const void *a, const void *b) {
    const struct entrada *x = *(struct entrada *const *) a;
    const struct entrada *y = *(struct entrada *const *) b;
    if (x->valor != y->valor)
        return x->valor < y->valor ? 1 : -1;
    return strcmp(x->clave, y->clave);
}

int main(void) {
    size_t tam;
    char *texto = lee_todo("quijote.txt", &tam);
    if (texto == NULL) {
        printf("No se puede leer quijote.txt\n");
        return 1;
    }
    struct tabla t = {calloc(INICIAL, sizeof(struct entrada *)), INICIAL, 0};
    if (t.cubetas == NULL)
        return 1;
    char pal[LARGA];
    size_t i = 0;
    long total = 0;
    while (palabra((const unsigned char *) texto, tam, &i, pal) > 0) {
        cuenta(&t, pal);
        total++;
    }
    struct entrada **todas = malloc(t.n * sizeof(struct entrada *));
    if (todas == NULL)
        return 1;
    size_t k = 0;
    for (size_t c = 0; c < t.ncubetas; c++)
        for (struct entrada *e = t.cubetas[c]; e != NULL; e = e->sig)
            todas[k++] = e;
    qsort(todas, t.n, sizeof(struct entrada *), compara);
    printf("%ld palabras, %zu distintas\n", total, t.n);
    for (size_t j = 0; j < 10 && j < t.n; j++)
        printf("%7ld %s\n", todas[j]->valor, todas[j]->clave);
    free(todas);
    vacia(&t);
    free(texto);
    return 0;
}
```

```{anywidget} ../widgets/vigilancia.mjs
{"archivo":"datos/vigilancia/26-palabras-4.json","config":{"etiqueta":"el libro","idea":"383 633 palabras, 22 943 distintas, y la que más sale es «que». ASan no encuentra nada, y Valgrind cuenta tantas liberaciones como reservas.","titulo":"El Quijote entero","ejecuciones":["sin","asan","valgrind"],"notas":{"sin":"Las diez primeras son palabras cortas, de las que unen a las demás. «don» es la 17, con 2714 veces.","valgrind":"Más de 45 000 reservas: casi todas, dos por cada palabra distinta, la entrada y su copia con <code>strdup</code>. Todas tienen su <code>free</code>."}}}
```

`main` junta las piezas. Lee el libro, saca las palabras una a una con `palabra` y las cuenta. Después copia a un array, `todas`, los punteros a las 22 943 entradas de la tabla, y lo ordena con `qsort`. `compara` pone primero la palabra que más veces sale y, si dos salen las mismas veces, la que va antes según `strcmp`. Así el orden no depende de cómo está la tabla por dentro, y los otros lenguajes pueden dar exactamente lo mismo.

Gana `que`, con 20 769 veces, seguida de `de` e `y`. Son las palabras que unen a las demás, y en cualquier libro en español salen las primeras. Para encontrar a los personajes hay que mirar más abajo (ejercicio 2).

ASan no encuentra nada, y Valgrind dice que todos los bloques se han liberado: ninguna fuga es posible. Cada `malloc`, `calloc`, `realloc` y `strdup` tiene su `free`, en `crece`, en `vacia` o al final de `main`.

### 5 · Probar las piezas

:::{tip} Predice
¿Cuántas palabras hay en `"bien-hecho"`? ¿Y en `"año 1605"`?
:::

```c
#include <stdio.h>
#include <string.h>

#define LARGA 64

int letra(const unsigned char *s, size_t i, size_t tam) {
    if ((s[i] >= 'a' && s[i] <= 'z') || (s[i] >= 'A' && s[i] <= 'Z'))
        return 1;
    if (s[i] == 0xC3 && i + 1 < tam && s[i + 1] >= 0x80 && s[i + 1] <= 0xBF &&
        s[i + 1] != 0x97 && s[i + 1] != 0xB7)
        return 2;
    return 0;
}

size_t palabra(const unsigned char *s, size_t tam, size_t *i, char *pal) {
    while (*i < tam && letra(s, *i, tam) == 0)
        (*i)++;
    size_t n = 0;
    int k;
    while (*i < tam && (k = letra(s, *i, tam)) > 0) {
        if (n + k < LARGA) {
            pal[n] = s[*i];
            if (k == 1 && s[*i] <= 'Z')
                pal[n] += 'a' - 'A';
            if (k == 2) {
                pal[n + 1] = s[*i + 1];
                if (s[*i + 1] <= 0x9E)
                    pal[n + 1] += 0x20;
            }
            n += k;
        }
        *i += k;
    }
    pal[n] = '\0';
    return n;
}

size_t cuantas(const char *s) {
    char pal[LARGA];
    size_t i = 0, n = 0;
    while (palabra((const unsigned char *) s, strlen(s), &i, pal) > 0)
        n++;
    return n;
}

const char *primera(const char *s) {
    static char pal[LARGA];
    size_t i = 0;
    palabra((const unsigned char *) s, strlen(s), &i, pal);
    return pal;
}

static int fallos = 0;

static void comprueba(int ok, const char *que) {
    printf("%s %s\n", ok ? "ok    " : "FALLA ", que);
    if (!ok)
        fallos++;
}

#define COMPRUEBA(e) comprueba((e), #e)

int main(void) {
    COMPRUEBA(cuantas("En un lugar de la Mancha") == 6);
    COMPRUEBA(cuantas("") == 0);
    COMPRUEBA(cuantas("¿¡—!?") == 0);
    COMPRUEBA(strcmp(primera("¡ÉL!"), "él") == 0);
    COMPRUEBA(strcmp(primera("SEÑOR"), "señor") == 0);
    COMPRUEBA(strcmp(primera("PINGÜINO"), "pingüino") == 0);
    COMPRUEBA(cuantas("bien-hecho") == 2);
    COMPRUEBA(cuantas("año 1605") == 1);
    COMPRUEBA(cuantas("3×4") == 0);
    printf("%d fallos\n", fallos);
    return fallos != 0;
}
```

```{anywidget} ../widgets/pruebas.mjs
{"archivo":"datos/pruebas/26-palabras-5.json","config":{"etiqueta":"pruebas","idea":"Nueve pruebas con los casos raros: el texto vacío, solo signos, mayúsculas con tilde, la diéresis, un guion, un número y el signo ×. Pasan todas, también con los sanitizers.","titulo":"Los casos de los bordes","ejecuciones":[{"nombre":"Pruebas"},{"nombre":"Con sanitizers","opciones":["-fsanitize=address,undefined"]}]}}
```

Contar 383 633 palabras no dice si están bien contadas. Las pruebas del capítulo 24 sí, una regla cada vez: un texto sin letras no tiene palabras, `ÉL` pasa a `él`, el guion parte `bien-hecho` en dos, y `1605` no es una palabra. La versión del libro entero se comprueba además contra otra escrita en Python, que da exactamente lo mismo (la caja de los tres lenguajes).

gcov dice que solo quedan sin ejecutar las líneas que se usan cuando una prueba falla. Pero una línea ejecutada no es un caso probado: falta, por ejemplo, una palabra demasiado larga para `pal` (ejercicio 6).

::::{div}
:class: afondo
### 6 · El tamaño de la tabla

:::{tip} Predice
¿Y si la tabla no creciera, y tuviera siempre 1024 cubetas? Con 22 943 palabras distintas, ¿cuántas palabras habría en cada cubeta, de media?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

#define CAP 4096
#define LARGA 64
#ifndef INICIAL
#define INICIAL 1
#endif
#ifndef CRECE
#define CRECE 1
#endif

struct entrada {
    char *clave;
    long valor;
    struct entrada *sig;
};

struct tabla {
    struct entrada **cubetas;
    size_t ncubetas;
    size_t n;
};

char *lee_todo(const char *nombre, size_t *tam) {
    FILE *f = fopen(nombre, "rb");
    if (f == NULL)
        return NULL;
    size_t cap = CAP, n = 0, leidos;
    char *t = malloc(cap);
    while (t != NULL && (leidos = fread(t + n, 1, cap - n, f)) > 0) {
        n += leidos;
        if (n == cap) {
            cap *= 2;
            char *mas = realloc(t, cap);
            if (mas == NULL)
                free(t);
            t = mas;
        }
    }
    fclose(f);
    *tam = n;
    return t;
}

int letra(const unsigned char *s, size_t i, size_t tam) {
    if ((s[i] >= 'a' && s[i] <= 'z') || (s[i] >= 'A' && s[i] <= 'Z'))
        return 1;
    if (s[i] == 0xC3 && i + 1 < tam && s[i + 1] >= 0x80 && s[i + 1] <= 0xBF &&
        s[i + 1] != 0x97 && s[i + 1] != 0xB7)
        return 2;
    return 0;
}

size_t palabra(const unsigned char *s, size_t tam, size_t *i, char *pal) {
    while (*i < tam && letra(s, *i, tam) == 0)
        (*i)++;
    size_t n = 0;
    int k;
    while (*i < tam && (k = letra(s, *i, tam)) > 0) {
        if (n + k < LARGA) {
            pal[n] = s[*i];
            if (k == 1 && s[*i] <= 'Z')
                pal[n] += 'a' - 'A';
            if (k == 2) {
                pal[n + 1] = s[*i + 1];
                if (s[*i + 1] <= 0x9E)
                    pal[n + 1] += 0x20;
            }
            n += k;
        }
        *i += k;
    }
    pal[n] = '\0';
    return n;
}

unsigned long hash(const char *s) {
    unsigned long h = 5381;
    while (*s != '\0') {
        h = h * 33 + (unsigned char) *s;
        s++;
    }
    return h;
}

void crece(struct tabla *t) {
    size_t nuevas = 2 * t->ncubetas;
    struct entrada **c = calloc(nuevas, sizeof(struct entrada *));
    if (c == NULL)
        exit(1);
    for (size_t i = 0; i < t->ncubetas; i++) {
        struct entrada *e = t->cubetas[i];
        while (e != NULL) {
            struct entrada *sig = e->sig;
            size_t j = hash(e->clave) % nuevas;
            e->sig = c[j];
            c[j] = e;
            e = sig;
        }
    }
    free(t->cubetas);
    t->cubetas = c;
    t->ncubetas = nuevas;
}

void cuenta(struct tabla *t, const char *pal) {
    size_t i = hash(pal) % t->ncubetas;
    for (struct entrada *e = t->cubetas[i]; e != NULL; e = e->sig)
        if (strcmp(e->clave, pal) == 0) {
            e->valor++;
            return;
        }
    struct entrada *e = malloc(sizeof(struct entrada));
    if (e == NULL || (e->clave = strdup(pal)) == NULL)
        exit(1);
    e->valor = 1;
    e->sig = t->cubetas[i];
    t->cubetas[i] = e;
    t->n++;
    if (CRECE && t->n > t->ncubetas)
        crece(t);
}

void vacia(struct tabla *t) {
    for (size_t i = 0; i < t->ncubetas; i++)
        while (t->cubetas[i] != NULL) {
            struct entrada *sig = t->cubetas[i]->sig;
            free(t->cubetas[i]->clave);
            free(t->cubetas[i]);
            t->cubetas[i] = sig;
        }
    free(t->cubetas);
}

int compara(const void *a, const void *b) {
    const struct entrada *x = *(struct entrada *const *) a;
    const struct entrada *y = *(struct entrada *const *) b;
    if (x->valor != y->valor)
        return x->valor < y->valor ? 1 : -1;
    return strcmp(x->clave, y->clave);
}

double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    size_t tam;
    char *texto = lee_todo("quijote.txt", &tam);
    if (texto == NULL) {
        printf("No se puede leer quijote.txt\n");
        return 1;
    }
    double t0 = ahora();
    struct tabla t = {calloc(INICIAL, sizeof(struct entrada *)), INICIAL, 0};
    if (t.cubetas == NULL)
        return 1;
    char pal[LARGA];
    size_t i = 0;
    long total = 0;
    while (palabra((const unsigned char *) texto, tam, &i, pal) > 0) {
        cuenta(&t, pal);
        total++;
    }
    double t1 = ahora();
    struct entrada **todas = malloc(t.n * sizeof(struct entrada *));
    if (todas == NULL)
        return 1;
    size_t k = 0;
    for (size_t c = 0; c < t.ncubetas; c++)
        for (struct entrada *e = t.cubetas[c]; e != NULL; e = e->sig)
            todas[k++] = e;
    qsort(todas, t.n, sizeof(struct entrada *), compara);
    printf("%ld palabras, %zu distintas\n", total, t.n);
    for (size_t j = 0; j < 10 && j < t.n; j++)
        printf("%7ld %s\n", todas[j]->valor, todas[j]->clave);
    printf("~ contar: %.1f ms\n", (t1 - t0) * 1e3);
    free(todas);
    vacia(&t);
    free(texto);
    return 0;
}
```

```{anywidget} ../widgets/rendimiento.mjs
{"archivo":"datos/rendimiento/26-palabras-6.json","config":{"etiqueta":"tabla","idea":"Con 1024 cubetas fijas, cada cubeta tiene unas 22 palabras, y cada búsqueda recorre muchas: strcmp ejecuta diez veces más instrucciones y falla casi veinte veces más en la caché.","titulo":"Crecer o no crecer","lineas":[83,112],"ejecuciones":[{"nombre":"La tabla crece"},{"nombre":"Fija, 1024 cubetas","opciones":["-DCRECE=0","-DINICIAL=1024"]}],"notas":{"1":"La tabla acaba con 32 768 cubetas, y la mayoría tiene una palabra o ninguna. La línea 83, la del hash, se lleva más instrucciones que la búsqueda.","2":"Con 1024 cubetas, cada búsqueda recorre una lista de unas 22 entradas, cada una en otro sitio del montón: es la lista enlazada del capítulo 25."}}}
```

Con `-DCRECE=0 -DINICIAL=1024`, la tabla empieza con 1024 cubetas y no crece nunca. Hay unas 22 palabras en cada cubeta, y cada búsqueda va comparando con `strcmp` por su lista. La línea 112, la de `strcmp`, pasa de unos 4 millones de instrucciones a más de 41 millones, y de unos 229 000 fallos de caché a más de 4 millones: cada entrada de la lista está en otro sitio del montón, como en el apartado 4 del capítulo 25. Contar tarda bastante más.

Crecer también cuesta: cada vez, `crece` vuelve a calcular el hash de todas las palabras que hay. Por eso la línea 83 ejecuta más instrucciones en la tabla que crece. Pero como el tamaño se duplica, solo crece 15 veces, y en total cuesta mucho menos que buscar en listas largas.

### 7 · Más allá de este libro

Las reglas de `letra` valen para el *Quijote* y para casi cualquier texto en español, pero no para todos. En UTF-8, las letras griegas o cirílicas también son de dos bytes, pero su primer byte no es `0xC3`; las de otros alfabetos ocupan tres o cuatro. Y pasar a minúsculas no siempre es sumar: la `ß` alemana, en mayúsculas, son dos letras, y en turco la `i` minúscula y la `İ` mayúscula llevan punto las dos. Para eso hay bibliotecas como ICU, que conocen las reglas de cada idioma.

Leer el archivo entero en memoria va bien con 2 MB. Con un archivo de muchos gigas, sería mejor leerlo por trozos, con cuidado de no partir una palabra por la mitad, o pedir al sistema que lo coloque en la memoria sin copiarlo (`mmap`).

`wc -w`, de la terminal, también cuenta palabras, y da un número parecido pero no el mismo: para `wc`, una palabra es lo que hay entre espacios, sea lo que sea (ejercicio 4). Contar palabras parece fácil hasta que hay que decir qué es una palabra.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Leer el archivo | `lee_todo`, con `fread` y `realloc` | `open(…).read()` | `fs::read_to_string(…)` |
| Partir en palabras | `letra`, mirando los bytes de UTF-8 | `c.isalpha()` y `c.lower()`, letra a letra | `split(\|c\| !c.is_alphabetic())` y `to_lowercase()` |
| Contar | La tabla hash, a mano | `collections.Counter` | `HashMap` y `*cuenta.entry(p).or_insert(0) += 1` |
| Ordenar | `qsort` con `compara` | `most_common(10)` | `sort_by`, porque un `HashMap` no tiene orden |
| Liberar | `vacia` y `free` | El recolector | Al acabar el bloque, solo |

Comprobado con Python 3.13 y Rust 1.97: con el *Quijote*, los dos escriben exactamente lo mismo que el programa en C. En `most_common`, las palabras que salen las mismas veces van en el orden en que aparecieron; entre las diez primeras no hay empates, y por eso coincide.
:::

## Conexiones

- Los capítulos 10, 14, 15 y 16 dieron las piezas: `realloc`, la tabla hash, `qsort` y los archivos.
- Los capítulos 23, 24 y 25 dieron las herramientas: los sanitizers y Valgrind, las pruebas, y Cachegrind para medir.
- Los libros de [Rust](https://rust.antonychanes.com/capitulos/palabras), [Haskell](https://haskell.antonychanes.com) y [Go](https://go.antonychanes.com) hacen el mismo proyecto, con el mismo libro y la misma salida.

## La grieta

El programa llama a `malloc` y a sus compañeras más de 45 000 veces, y nunca se ha preguntado qué hacen. El capítulo 20 se asomó por dentro: las cabeceras, los trozos, la tcache. Pero ¿cómo decide `malloc` qué dirección devolver? ¿Qué hace `free` con el bloque que le dan? ¿Y por qué `realloc` a veces mueve el bloque y a veces no? La mejor forma de saberlo es escribir uno. Es el último proyecto, el capítulo 27: *Escribir tu propio `malloc`*.

## Ejercicios

1. **Las veinte primeras.** Cambia el 10 de `main` por un 20. ¿Qué palabras salen de la 11 a la 20?

2. **Los personajes.** Escribe una función `long veces(struct tabla *t, const char *pal)` que busque una palabra en la tabla y diga cuántas veces sale, o 0. ¿Cuántas veces salen `quijote`, `sancho`, `dulcinea` y `rocinante`?

3. **Una sola vez.** ¿Cuántas palabras distintas salen una sola vez en todo el libro?

4. **Lo que cuenta `wc`.** Ejecuta `wc -w quijote.txt`. ¿Cuántas palabras dice? ¿Por qué no tiene por qué coincidir?

5. **Cuántas veces crece.** Cuenta las llamadas a `crece` con una variable global. ¿Cuántas son, y cuántas cubetas tiene la tabla al final? ¿Y si empieza con `-DINICIAL=1024`?

6. **Una palabra demasiado larga.** Añade al apartado 5 una prueba con una palabra de 70 letras `a`. ¿Cuántas palabras cuenta `cuantas`? ¿Cuántos bytes tiene la que devuelve `primera`?

::::{div}
:class: afondo
7. **Un texto que acaba a medias.** En `letra`, quita `i + 1 < tam`, y haz que el programa lea un archivo con los bytes `Fin` y `0xC3`, la mitad de una letra (`printf 'Fin\303' > corto.txt`). ¿Qué escribe el programa? ¿Y compilado con ASan? ¿Qué dice Valgrind?

8. **En Rust.** Escribe la versión de Rust de la caja: lee el libro, cuenta con un `HashMap`, ordena con `sort_by` y escribe lo mismo que el programa en C. Compara las dos salidas con `diff`.
::::

## Solucionario

1. `con` (4275), `por` (3945), `lo` (3492), `las` (3486), `le` (3420), `su` (3388), `don` (2714), `del` (2536), `me` (2345) y `como` (2270).
2. `quijote`, 2241 veces; `sancho`, 2174; `dulcinea`, 286; `rocinante`, 207.

   ```c
   long veces(struct tabla *t, const char *pal) {
       for (struct entrada *e = t->cubetas[hash(pal) % t->ncubetas]; e != NULL; e = e->sig)
           if (strcmp(e->clave, pal) == 0)
               return e->valor;
       return 0;
   }
   ```
3. 11 151, casi la mitad de las 22 943 distintas. Pasa en casi cualquier texto largo: muchas palabras salen una sola vez.
4. En una terminal en UTF-8, como casi todas las de hoy, `wc` dice 386 614, unas 3000 más que nuestras 383 633. Para `wc`, una palabra es todo lo que hay entre espacios, así que también cuenta los números y casi 3000 rayas que van sueltas. Una raya pegada, como en `—dijo`, no suma nada. Y `contento,que`, sin espacio después de la coma, es para él una sola palabra, y para nuestro programa, dos. Con `LC_ALL=C wc -w quijote.txt` no cuenta las rayas sueltas, y dice 383 630: muy cerca de las nuestras, pero por casualidad.
5. 15 veces, de 1 a 32 768 cubetas. Empezando con 1024, crece 5 veces, hasta las mismas 32 768.
6. Cuenta una palabra, y `primera` devuelve 63 letras `a`: `palabra` guarda como mucho `LARGA - 1` bytes y el `'\0'`, y salta el resto de la palabra. Las dos pruebas pasan. La palabra más larga del *Quijote*, `bienintencionadamente`, tiene 21 bytes.

::::{div}
:class: afondo
7. Sin herramientas escribe `fin`, como si no pasara nada: `letra` lee el byte siguiente al texto, que está dentro del bloque de `lee_todo` pero nadie ha escrito, y aquí no parecía parte de una letra. Con ASan escribe `finþ`: ASan rellena cada bloque nuevo con el byte `0xBE`, y `0xC3 0xBE` es una `þ`. ASan no avisa, porque el byte está dentro del bloque reservado. Valgrind sí: `Conditional jump or move depends on uninitialised value(s)` en `letra`, dos veces. Un error de este tipo puede dar un resultado distinto en cada ordenador.
8. `diff` no escribe nada: las dos salidas son idénticas.

   ```rust
   use std::collections::HashMap;
   use std::fs;

   fn main() {
       let texto = fs::read_to_string("quijote.txt").unwrap();
       let mut cuenta: HashMap<String, u64> = HashMap::new();
       let mut total = 0;
       for p in texto.split(|c: char| !c.is_alphabetic()).filter(|p| !p.is_empty()) {
           *cuenta.entry(p.to_lowercase()).or_insert(0) += 1;
           total += 1;
       }
       let mut todas: Vec<_> = cuenta.iter().collect();
       todas.sort_by(|a, b| b.1.cmp(a.1).then(a.0.cmp(b.0)));
       println!("{} palabras, {} distintas", total, cuenta.len());
       for (p, n) in todas.iter().take(10) {
           println!("{:7} {}", n, p);
       }
   }
   ```
::::
