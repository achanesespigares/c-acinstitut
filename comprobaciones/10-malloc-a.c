#include <stdio.h>

struct alumno {
    char nombre[12];
    int edad;
    double nota;
};

int main(void) {
    printf("%zu %zu\n", 10 * sizeof(double), 10 * sizeof(struct alumno));
    return 0;
}
