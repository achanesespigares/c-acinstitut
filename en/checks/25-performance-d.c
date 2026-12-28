#include <stdio.h>
#include <stdlib.h>
#include <time.h>

#define N 100000

struct node {
    int value;
    struct node *next;
};

long sum_array(const int *v) {
    long s = 0;
    for (int i = 0; i < N; i++)
        s += v[i];
    return s;
}

long sum_list(const struct node *p) {
    long s = 0;
    for (; p != NULL; p = p->next)
        s += p->value;
    return s;
}

double now(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    static int v[N];
    static struct node *nodes[N];
    for (int i = 0; i < N; i++) {
        v[i] = 1;
        nodes[i] = malloc(sizeof(struct node));
        nodes[i]->value = 1;
    }
    for (int i = 0; i < N - 1; i++)
        nodes[i]->next = nodes[i + 1];
    nodes[N - 1]->next = NULL;
    double t0 = now();
    long a = sum_array(v);
    double t1 = now();
    long b = sum_list(nodes[0]);
    double t2 = now();
    printf("array %ld, list %ld\n", a, b);
    printf("~ sum_array: %.3f ms\n", (t1 - t0) * 1e3);
    printf("~ sum_list: %.3f ms\n", (t2 - t1) * 1e3);
    for (int i = 0; i < N; i++)
        free(nodes[i]);
    return 0;
}
