#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

size_t cabecera(void *p) {
    return ((size_t *) p)[-1];
}

int main(void) {
    char *inicio = sbrk(0);
    char *p = malloc(1);
    printf("%td %#zx\n", p - inicio, cabecera(inicio + 16));
    free(p);
    return 0;
}
