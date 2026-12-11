#include <stdio.h>
#include <stdlib.h>

int *crea(int n) {
    int *v = malloc(n * sizeof(int));
    return v;
}

void libera(int **p) {
    free(*p);
    *p = NULL;
}

int main(void) {
    int *a = crea(3);
    a[0] = 1;
    free(a);
    if (a == NULL) puts("nulo");
    printf("%d\n", a[0]);
    int *b = crea(2);
    free(b);
    b = crea(2);
    b[0] = 5;
    printf("%d\n", b[0]);
    libera(&b);
    char *s = malloc(4);
    free(s);
    puts(s);
    int x = 5;
    int *q = &x;
    free(q);
    return 0;
}
