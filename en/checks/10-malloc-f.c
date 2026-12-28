#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *p = malloc(sizeof(int));
    if (p == NULL)
        return 1;
    *p = 42;
    free(p);
    int *q = malloc(sizeof(int));
    if (q == NULL)
        return 1;
    *q = 5;
    printf("%d\n", *p);
    free(q);
    return 0;
}
