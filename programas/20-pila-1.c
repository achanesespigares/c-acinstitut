#include <stdio.h>

int suma(int a, int b) {
    int s = a + b;
    return s;
}

int main(void) {
    int x = 3;
    int r = suma(x, 4);
    printf("%d\n", r);
    return 0;
}
