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
    int v[] = {10, 20, 30, 40, 50, 60, 70};
    int clave = 60;
    int *p = bsearch(&clave, v, 7, sizeof(int), compara);
    if (p != NULL)
        printf("60 está en v[%td]\n", p - v);
    clave = 65;
    p = bsearch(&clave, v, 7, sizeof(int), compara);
    printf("65: %s\n", p != NULL ? "está" : "no está");
    return 0;
}
