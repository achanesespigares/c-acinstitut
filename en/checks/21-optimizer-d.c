#include <stdio.h>

int sum(int a, int b) {
    int s = a + b;
    return s;
}

int main(void) {
    int x = 3 * 4;
    int y = sum(x, 1);
    printf("%d\n", y);
    return 0;
}
