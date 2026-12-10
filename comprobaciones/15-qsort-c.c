#include <stdio.h>
#include <stdlib.h>

int al_reves(const void *a, const void *b) {
    int x = *(const int *) a;
    int y = *(const int *) b;
    if (x < y)
        return 1;
    if (x > y)
        return -1;
    return 0;
}

int al_reves_corto(const void *a, const void *b) {
    int x = *(const int *) a;
    int y = *(const int *) b;
    return (x < y) - (x > y);
}

int main(void) {
    int v[] = {40, 10, 30, 20}, w[] = {40, 10, 30, 20};
    qsort(v, 4, sizeof(int), al_reves);
    qsort(w, 4, sizeof(int), al_reves_corto);
    printf("%d %d %d %d / %d %d %d %d\n", v[0], v[1], v[2], v[3], w[0], w[1], w[2], w[3]);
    return 0;
}
