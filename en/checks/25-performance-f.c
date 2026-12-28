#include <stdio.h>
#include <time.h>

#define N 100000

struct point {
    double x, y, z, weight;
};

static struct point points[N];
static double xs[N];

double average_x_structs(void) {
    double s = 0;
    for (int i = 0; i < N; i++)
        s += points[i].x;
    return s / N;
}

double average_x_array(void) {
    double s = 0;
    for (int i = 0; i < N; i++)
        s += xs[i];
    return s / N;
}

double now(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    for (int i = 0; i < N; i++) {
        points[i].x = 2;
        xs[i] = 2;
    }
    double t0 = now();
    double a = average_x_structs();
    double t1 = now();
    double b = average_x_array();
    double t2 = now();
    printf("struct point: %zu bytes\naverages: %g %g\n", sizeof(struct point), a, b);
    printf("~ average_x_structs: %.3f ms\n", (t1 - t0) * 1e3);
    printf("~ average_x_array: %.3f ms\n", (t2 - t1) * 1e3);
    return 0;
}
