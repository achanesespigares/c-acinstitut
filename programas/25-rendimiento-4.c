#include <stdio.h>
#include <stdlib.h>
#include <time.h>

#define N 100000

struct nodo {
    int valor;
    struct nodo *sig;
};

long suma_array(const int *v) {
    long s = 0;
    for (int i = 0; i < N; i++)
        s += v[i];
    return s;
}

long suma_lista(const struct nodo *p) {
    long s = 0;
    for (; p != NULL; p = p->sig)
        s += p->valor;
    return s;
}

double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    static int v[N];
    static struct nodo *nodos[N];
    for (int i = 0; i < N; i++) {
        v[i] = 1;
        nodos[i] = malloc(sizeof(struct nodo));
        nodos[i]->valor = 1;
    }
    srand(1);
    for (int i = N - 1; i > 0; i--) {
        int j = rand() % (i + 1);
        struct nodo *t = nodos[i];
        nodos[i] = nodos[j];
        nodos[j] = t;
    }
    for (int i = 0; i < N - 1; i++)
        nodos[i]->sig = nodos[i + 1];
    nodos[N - 1]->sig = NULL;
    double t0 = ahora();
    long a = suma_array(v);
    double t1 = ahora();
    long b = suma_lista(nodos[0]);
    double t2 = ahora();
    printf("array %ld, lista %ld\n", a, b);
    printf("~ suma_array: %.3f ms\n", (t1 - t0) * 1e3);
    printf("~ suma_lista: %.3f ms\n", (t2 - t1) * 1e3);
    for (int i = 0; i < N; i++)
        free(nodos[i]);
    return 0;
}
