#include <stdio.h>
#include <stdlib.h>

int compara(const void *a, const void *b) {
    return *(const int *) a - *(const int *) b;
}

int main(void) {
    int v[] = {2000000000, -2000000000, 0};
    qsort(v, 3, sizeof(int), compara);
    printf("%d %d %d\n", v[0], v[1], v[2]);
    printf("%d %lld\n", 2147483647, 4000000000LL - 4294967296LL);
    return 0;
}
