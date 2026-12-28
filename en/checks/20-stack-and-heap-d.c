#include <stdio.h>
#include <stdlib.h>
#include <malloc.h>

size_t header(void *p) {
    return ((size_t *) p)[-1];
}

int main(void) {
    size_t request[] = {1, 24, 25, 40, 100, 1000};
    for (int i = 0; i < 6; i++) {
        char *p = malloc(request[i]);
        printf("%zu: header %#zx, chunk %zu, usable %zu\n", request[i], header(p), header(p) & ~(size_t) 7, malloc_usable_size(p));
        free(p);
    }
    return 0;
}
