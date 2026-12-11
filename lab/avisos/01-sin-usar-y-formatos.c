#include <stdio.h>

int f(int a, int b) {
    int x;
    int y = 3;
    int z;
    z = 4;
    return a;
}

int g(int n) {
    if (n > 0)
        return 1;
}

int main(void) {
    double d = 2.5;
    printf("%d %s\n", d, 3);
    printf("%d %d\n", 1);
    printf("%d\n", 1, 2);
    long l = 5;
    printf("%d %f\n", l, 4);
    return f(1, 2) + g(1);
}
