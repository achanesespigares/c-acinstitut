#include <stdio.h>

long calls = 0;

int fib(int n) {
    calls++;
    if (n < 2)
        return n;
    return fib(n - 1) + fib(n - 2);
}

int main(void) {
    int f = fib(20);
    printf("%d %ld\n", f, calls);
    return 0;
}
