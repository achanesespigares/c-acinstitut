#include <stdio.h>

void apunta(int **pp, int *destino) {
    *pp = destino;
}

int main(void) {
    int a = 1;
    int b = 2;
    int *p = &a;
    apunta(&p, &b);
    printf("%d\n", *p);
    return 0;
}
