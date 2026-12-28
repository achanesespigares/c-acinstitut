#include <stdio.h>

int twice(int x) {
    return 2 * x
}

int main(void) {
    int n = twice(3)
    printf("%d\n", n);
    return 0;
}
