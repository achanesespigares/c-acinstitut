#include <stdio.h>

struct alumno {
    char nombre[12];
    int edad;
    double nota;
};

int main(void) {
    struct alumno a = {"Ana", 17, 8.5};
    struct alumno b = a;
    b.nota = 10;
    printf("%.2f %.2f\n", a.nota, b.nota);
    return 0;
}
