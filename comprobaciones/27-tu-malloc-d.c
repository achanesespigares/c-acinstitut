#include <stdio.h>
#include <stdlib.h>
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
    if (b == sig || (ant != NULL && b < ant + ant->tam)) {
        fprintf(stderr, "mi_free: doble free\n");
        abort();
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
    mi_free(c);
    printf("no debería llegar aquí\n");
    return 0;
}
