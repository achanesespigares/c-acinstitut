#include <stdio.h>

int add(int a, int b) {
    return a + b;
}

int subtract(int a, int b) {
    return a - b;
}

int multiply(int a, int b) {
    return a * b;
}

int divide(int a, int b) {
    return a / b;
}

struct operation {
    char symbol;
    int (*run)(int, int);
};

int calculate(const struct operation ops[], int n, char symbol, int a, int b) {
    for (int i = 0; i < n; i++)
        if (ops[i].symbol == symbol)
            return ops[i].run(a, b);
    return 0;
}

int main(int argc, char *argv[]) {
    (void) argv;
    const struct operation ops[] = {{'+', add}, {'-', subtract}, {'*', multiply}, {'/', divide}};
    printf("%d %zu\n", calculate(ops, 4, '/', 7, 2), sizeof(struct operation));
    fflush(stdout);
    if (argc > 1)
        printf("%d\n", calculate(ops, 4, '/', 7, 0));
    return 0;
}
