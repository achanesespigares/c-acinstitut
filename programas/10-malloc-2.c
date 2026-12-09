#include <stdio.h>
#include <stdlib.h>

int *cuadrados(int n) {
    int *v = malloc(n * sizeof(int));
    if (v == NULL)
        return NULL;
    for (int i = 0; i < n; i++)
        v[i] = (i + 1) * (i + 1);
    return v;
}

int main(void) {
    int n;
    printf("¿Cuántos? ");
    if (scanf("%d", &n) != 1 || n <= 0)
        return 1;
    int *c = cuadrados(n);
    if (c == NULL)
        return 1;
    printf("El último es %d\n", c[n - 1]);
    free(c);
    return 0;
}
