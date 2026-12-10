#include <stdio.h>

#define CUADRADO(x) x * x
#define CUADRADO_BIEN(x) ((x) * (x))

int main(void) {
    int a = CUADRADO(1 + 2);
    int b = CUADRADO_BIEN(1 + 2);
    printf("%d %d\n", a, b);
    return 0;
}
