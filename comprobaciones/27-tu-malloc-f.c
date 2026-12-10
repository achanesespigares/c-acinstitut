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
    char *e = mi_realloc(NULL, 10);
    COMPRUEBA(e != NULL);
    char *x = mi_malloc(10), *y = mi_malloc(10), *z = mi_malloc(10);
    mi_free(x);
    mi_free(z);
    mi_free(y);
    mi_free(e);
    COMPRUEBA(cuenta_libres() == UNIDADES);
    printf("%d fallos\n", fallos);
    return fallos != 0;
}
