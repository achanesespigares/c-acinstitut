#include <stdio.h>

int maximo(int a, int b) {
    if (a > b)
        return a;
    return b;
}

int maximo3(int a, int b, int c) {
    return maximo(maximo(a, b), c);
}

int main(void) {
    int m = maximo3(4, 9, 6);
    printf("%d\n", m);
    return 0;
}
