#include <stdio.h>
#include <time.h>

int is_prime(int n) {
    if (n < 2)
        return 0;
    for (int d = 2; d * d <= n; d++)
        if (n % d == 0)
            return 0;
    return 1;
}

int count_primes(int limit) {
    int count = 0;
    for (int n = 0; n < limit; n++)
        count += is_prime(n);
    return count;
}

double now(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    for (int run = 1; run <= 3; run++) {
        double t0 = now();
        int c = count_primes(20000);
        double t1 = now();
        printf("%d primes below 20000\n", c);
        printf("~ run %d: %.2f ms\n", run, (t1 - t0) * 1e3);
    }
    return 0;
}
