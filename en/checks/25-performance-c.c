#include <stdio.h>
#include <time.h>

#define N 1024

static long m[N][N];

long by_rows(void) {
    long s = 0;
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++)
            s += m[i][j];
    return s;
}

long by_columns(void) {
    long s = 0;
    for (int j = 0; j < N; j++)
        for (int i = 0; i < N; i++)
            s += m[i][j];
    return s;
}

double now(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++)
            m[i][j] = 1;
    double t0 = now();
    long a = by_rows();
    double t1 = now();
    long b = by_columns();
    double t2 = now();
    printf("by rows: %ld\nby columns: %ld\n", a, b);
    printf("~ by_rows: %.2f ms\n", (t1 - t0) * 1e3);
    printf("~ by_columns: %.2f ms\n", (t2 - t1) * 1e3);
    return 0;
}
