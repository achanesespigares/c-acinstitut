#include <stdio.h>

int sum(int a, int b) {
    int s = a + b;
    return s;
}

int main(void) {
    int x = 3;
    int r = sum(x, 4);
    printf("%d\n", r);
    return 0;
}
