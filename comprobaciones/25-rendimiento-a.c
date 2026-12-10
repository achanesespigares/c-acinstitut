#include <stdio.h>
#include <time.h>

int es_primo(int n) {
    if (n < 2)
        return 0;
    for (int d = 2; d * d <= n; d++)
        if (n % d == 0)
            return 0;
    return 1;
}

int cuenta_primos(int hasta) {
    int cuenta = 0;
    for (int n = 0; n < hasta; n++)
        cuenta += es_primo(n);
    return cuenta;
}

double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    for (int vez = 1; vez <= 3; vez++) {
        double t0 = ahora();
        int c = cuenta_primos(20000);
        double t1 = ahora();
        printf("%d primos por debajo de 20000\n", c);
        printf("~ vez %d: %.2f ms\n", vez, (t1 - t0) * 1e3);
    }
    return 0;
}
