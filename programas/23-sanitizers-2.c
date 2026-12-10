#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *p = malloc(4 * sizeof(int));
    if (p == NULL)
        return 1;
    p[0] = 5;
    free(p);
    int *q = malloc(4 * sizeof(int));
    if (q == NULL)
        return 1;
    q[0] = 7;
    printf("%d\n", p[0]);
    free(q);
    return 0;
}
