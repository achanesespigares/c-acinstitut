#include <stdckdint.h>
#include <stdint.h>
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

void *mi_calloc(size_t n, size_t tam) {
    size_t total;
    if (ckd_mul(&total, n, tam))
        return NULL;
    void *p = mi_malloc(total);
    if (p != NULL)
        memset(p, 0, total);
    return p;
}

int main(void) {
    int *a = mi_malloc(4 * sizeof(int));
    for (int i = 0; i < 4; i++)
        a[i] = 99;
    mi_free(a);
    int *b = mi_calloc(4, sizeof(int));
    printf("en el sitio de a: %s; %d %d %d %d\n", b != NULL ? "sí" : "no", b[0], b[1], b[2], b[3]);
    printf("mi_calloc(SIZE_MAX / 2, 4): %s\n", mi_calloc(SIZE_MAX / 2, 4) == NULL ? "NULL" : "un bloque");
    printf("(SIZE_MAX / 2) * 4 sin comprobar: %zu\n", (SIZE_MAX / 2) * 4);
    return 0;
}
