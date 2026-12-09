#include <stdio.h>

void divide(int a, int b, int *cociente, int *resto) {
    *cociente = a / b;
    *resto = a % b;
}

int main(void) {
    int c;
    int r;
    divide(17, 5, &c, &r);
    printf("17 = 5 · %d + %d\n", c, r);
    return 0;
}
