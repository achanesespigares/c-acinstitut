#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

size_t header(void *p) {
    return ((size_t *) p)[-1];
}

int main(void) {
    char *start = sbrk(0);
    char *p = malloc(1);
    printf("%td %#zx\n", p - start, header(start + 16));
    free(p);
    return 0;
}
