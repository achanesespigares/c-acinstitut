#include <stdio.h>

int doble(int x) {
    return 2 * x;
}

int main(void) {
    int (*f)(int) = doble;
    printf("%d %zu\n", f(4), sizeof f);
    return 0;
}
