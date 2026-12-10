#include <stdio.h>

int factorial(int n) {
    if (n <= 1)
        return 1;
    return n * factorial(n - 1);
}

int main(void) {
    int f = factorial(3);
    printf("%d\n", f);
    return 0;
}
