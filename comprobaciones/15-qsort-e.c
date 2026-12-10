#include <stdio.h>
#include <stdlib.h>

int veces = 0;

int compara(const void *a, const void *b) {
    veces++;
    int x = *(const int *) a;
    int y = *(const int *) b;
    if (x < y)
        return -1;
    if (x > y)
        return 1;
    return 0;
}

int main(void) {
    static int v[1000];
    for (int i = 0; i < 1000; i++)
        v[i] = 2 * i;
    int maximo = 0;
    for (int k = -1; k < 2000; k++) {
        veces = 0;
        bsearch(&k, v, 1000, sizeof(int), compara);
        if (veces > maximo)
            maximo = veces;
    }
    printf("%d\n", maximo);
    return 0;
}
