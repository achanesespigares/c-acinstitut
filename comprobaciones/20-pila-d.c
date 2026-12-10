#include <stdio.h>
#include <stdlib.h>
#include <malloc.h>

size_t cabecera(void *p) {
    return ((size_t *) p)[-1];
}

int main(void) {
    size_t pide[] = {1, 24, 25, 40, 100, 1000};
    for (int i = 0; i < 6; i++) {
        char *p = malloc(pide[i]);
        printf("%zu: cabecera %#zx, trozo %zu, útiles %zu\n", pide[i], cabecera(p), cabecera(p) & ~(size_t) 7, malloc_usable_size(p));
        free(p);
    }
    return 0;
}
