#include <stdio.h>

int cuadrado(int x) {
    int c = x * x;
    return c;
}

int suma_cuadrados(int n) {
    int s = 0;
    for (int i = 1; i <= n; i++)
        s = s + cuadrado(i);
    return s;
}

int main(void) {
    printf("%d\n", suma_cuadrados(3));
    return 0;
}
