#include <stdio.h>
#include <stdlib.h>
#include <time.h>

#define LECTURAS 4194304

long salta(const int *v, int n) {
    long s = 0;
    int j = 0;
    for (int k = 0; k < LECTURAS; k++) {
        s += v[j];
        j = (j + 1031) & (n - 1);
    }
    return s;
}

double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    int *v = malloc(N * sizeof(int));
    if (v == NULL)
        return 1;
    for (int i = 0; i < N; i++)
        v[i] = 1;
    double t0 = ahora();
    long s = salta(v, N);
    double t1 = ahora();
    printf("%d int (%zu KiB): %ld lecturas\n", N, N * sizeof(int) / 1024, s);
    printf("~ salta: %.2f ms\n", (t1 - t0) * 1e3);
    free(v);
    return 0;
}
