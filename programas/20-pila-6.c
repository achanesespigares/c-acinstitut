#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *a = malloc(16);
    int *b = malloc(16);
    free(a);
    free(b);
    int *c = malloc(16);
    int *d = malloc(16);
    printf("%d %d\n", c == b, d == a);
    free(c);
    free(d);
    return 0;
}
