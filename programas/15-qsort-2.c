#include <stdio.h>
#include <stdlib.h>

int compara(const void *a, const void *b) {
    int x = *(const int *) a;
    int y = *(const int *) b;
    if (x < y)
        return -1;
    if (x > y)
        return 1;
    return 0;
}

int main(void) {
    int v[] = {40, 10, 30, 20};
    qsort(v, 4, sizeof(int), compara);
    for (int i = 0; i < 4; i++)
        printf("%d ", v[i]);
    printf("\n");
    return 0;
}
