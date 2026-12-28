#include <stdio.h>
#include <stdlib.h>

size_t header(void *p) {
    return ((size_t *) p)[-1];
}

int main(void) {
    char *p = malloc(100000);
    char *q = malloc(200000);
    printf("%#zx %#zx\n", header(p), header(q));
    free(p);
    free(q);
    return 0;
}
