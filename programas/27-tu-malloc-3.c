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
