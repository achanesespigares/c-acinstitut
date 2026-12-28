#include <stdio.h>
#include <stdlib.h>

int *create(int n) {
    int *v = malloc(n * sizeof(int));
    return v;
}

void release(int **p) {
    free(*p);
    *p = NULL;
}

int main(void) {
    int *a = create(3);
    a[0] = 1;
    free(a);
    if (a == NULL) puts("null");
    printf("%d\n", a[0]);
    int *b = create(2);
    free(b);
    b = create(2);
    b[0] = 5;
    printf("%d\n", b[0]);
    release(&b);
    char *s = malloc(4);
    free(s);
    puts(s);
    int x = 5;
    int *q = &x;
    free(q);
    return 0;
}
