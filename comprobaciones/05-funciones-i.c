#include <stdio.h>

int cuadrado(int x);

int main(void) {
    printf("%d\n", cuadrado(7));
    return 0;
}

int cuadrado(int x) {
    return x * x;
}
