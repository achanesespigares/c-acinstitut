#include <stdio.h>
#include <limits.h>

int suma_uno(int x) {
    int y = x + 1;
    if (y < x)
        printf("se ha pasado\n");
    return y;
}

int main(void) {
    int r = suma_uno(INT_MAX);
    printf("%d\n", r);
    return 0;
}
