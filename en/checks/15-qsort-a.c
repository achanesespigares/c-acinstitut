#include <stdio.h>

int twice(int x) {
    return 2 * x;
}

int main(void) {
    int (*f)(int) = twice;
    printf("%d %zu\n", f(4), sizeof f);
    return 0;
}
