#include <stdio.h>

long llamadas = 0;

int fib(int n) {
    llamadas++;
    if (n < 2)
        return n;
    return fib(n - 1) + fib(n - 2);
}

int main(void) {
    int f = fib(20);
    printf("%d %ld\n", f, llamadas);
    return 0;
}
