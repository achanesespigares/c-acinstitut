#include <stdio.h>

int suma(int a, int b) {
    return a + b;
}

int resta(int a, int b) {
    return a - b;
}

int producto(int a, int b) {
    return a * b;
}

int cociente(int a, int b) {
    return a / b;
}

struct operacion {
    char simbolo;
    int (*hace)(int, int);
};

int calcula(const struct operacion ops[], int n, char simbolo, int a, int b) {
    for (int i = 0; i < n; i++)
        if (ops[i].simbolo == simbolo)
            return ops[i].hace(a, b);
    return 0;
}

int main(int argc, char *argv[]) {
    (void) argv;
    const struct operacion ops[] = {{'+', suma}, {'-', resta}, {'*', producto}, {'/', cociente}};
    printf("%d %zu\n", calcula(ops, 4, '/', 7, 2), sizeof(struct operacion));
    fflush(stdout);
    if (argc > 1)
        printf("%d\n", calcula(ops, 4, '/', 7, 0));
    return 0;
}
