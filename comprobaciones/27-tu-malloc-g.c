#include <stdio.h>
#include <stddef.h>
#include <string.h>
#include <sanitizer/asan_interface.h>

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
            ASAN_POISON_MEMORY_REGION(b, sizeof *b);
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
    ASAN_UNPOISON_MEMORY_REGION(b, sizeof *b);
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
