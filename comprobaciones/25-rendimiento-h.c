#include <stdio.h>
#include <stdlib.h>
#include <time.h>

#define N 100000

int compara(const void *a, const void *b) {
    return *(const int *) a - *(const int *) b;
}

double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    static int v[N];
    srand(1);
    for (int i = 0; i < N; i++)
        v[i] = rand() % 256;
#ifdef ORDENADO
    qsort(v, N, sizeof v[0], compara);
#endif
    double t0 = ahora();
    long s = 0;
    for (int i = 0; i < N; i++)
        if (v[i] >= 128)
            s += v[i];
    double t1 = ahora();
    printf("%ld\n", s);
    printf("~ bucle: %.3f ms\n", (t1 - t0) * 1e3);
    return 0;
}
