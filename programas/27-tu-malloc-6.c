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
