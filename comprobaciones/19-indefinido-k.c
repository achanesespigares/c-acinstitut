#include <stdio.h>

int f(int *a, float *b) {
    *a = 1;
    *b = 2.0f;
    return *a;
}

int main(void) {
    int x = 0;
    printf("%d\n", f(&x, (float *) &x));
    return 0;
}
