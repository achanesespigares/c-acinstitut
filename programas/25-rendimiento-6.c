#include <stdio.h>
#include <time.h>

#define N 100000

struct punto {
    double x, y, z, peso;
    char nombre[32];
};

static struct punto puntos[N];
static double xs[N];

double media_x_structs(void) {
    double s = 0;
    for (int i = 0; i < N; i++)
        s += puntos[i].x;
    return s / N;
}

double media_x_array(void) {
    double s = 0;
    for (int i = 0; i < N; i++)
        s += xs[i];
    return s / N;
}

double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    for (int i = 0; i < N; i++) {
        puntos[i].x = 2;
        xs[i] = 2;
    }
    double t0 = ahora();
    double a = media_x_structs();
    double t1 = ahora();
    double b = media_x_array();
    double t2 = ahora();
    printf("struct punto: %zu bytes\nmedias: %g %g\n", sizeof(struct punto), a, b);
    printf("~ media_x_structs: %.3f ms\n", (t1 - t0) * 1e3);
    printf("~ media_x_array: %.3f ms\n", (t2 - t1) * 1e3);
    return 0;
}
