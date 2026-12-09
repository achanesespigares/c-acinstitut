#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *v = malloc(2 * sizeof(int));
    int *otro = malloc(sizeof(int));
    if (v == NULL || otro == NULL)
        return 1;
    v[0] = 10;
    v[1] = 20;
    int *nuevo = realloc(v, 8 * sizeof(int));
    if (nuevo == NULL)
        return 1;
    v = nuevo;
    v[7] = 80;
    printf("%d %d %d\n", v[0], v[1], v[7]);
    free(v);
    free(otro);
    return 0;
}
