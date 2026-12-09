#include <stdio.h>

void intercambia(int *a, int *b) {
    int t = *a;
    *a = *b;
    *b = t;
}

int main(void) {
    int x = 3;
    int y = 8;
    intercambia(&x, &y);
    printf("%d %d\n", x, y);
    return 0;
}
