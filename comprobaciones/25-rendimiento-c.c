#include <stdio.h>
#include <time.h>

#define N 1024

static long m[N][N];

long por_filas(void) {
    long s = 0;
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++)
            s += m[i][j];
    return s;
}

long por_columnas(void) {
    long s = 0;
    for (int j = 0; j < N; j++)
        for (int i = 0; i < N; i++)
            s += m[i][j];
    return s;
}

double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++)
            m[i][j] = 1;
    double t0 = ahora();
    long a = por_filas();
    double t1 = ahora();
    long b = por_columnas();
    double t2 = ahora();
    printf("por filas: %ld\npor columnas: %ld\n", a, b);
    printf("~ por_filas: %.2f ms\n", (t1 - t0) * 1e3);
    printf("~ por_columnas: %.2f ms\n", (t2 - t1) * 1e3);
    return 0;
}
