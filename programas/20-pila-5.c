#include <stdio.h>
#include <stdlib.h>

int main(void) {
    char *a = malloc(12);
    char *b = malloc(24);
    char *c = malloc(25);
    char *d = malloc(100);
    printf("%td %td %td\n", b - a, c - b, d - c);
    free(a);
    free(b);
    free(c);
    free(d);
    return 0;
}
