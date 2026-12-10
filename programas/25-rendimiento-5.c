#include <stdio.h>
#include <time.h>

#define N 1048576

static int v[N];

long suma(const int *a, int n) {
    long s = 0;
    for (int i = 0; i < n; i++)
        s += a[i];
    return s;
}

double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    for (int i = 0; i < N; i++)
        v[i] = 1;
    double t0 = ahora();
    long s = suma(v, N);
    double t1 = ahora();
    printf("suma %ld\n", s);
    printf("~ suma: %.3f ms\n", (t1 - t0) * 1e3);
    return 0;
}
