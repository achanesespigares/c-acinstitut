#include <stdio.h>

struct alumno {
    char nombre[12];
    int edad;
    double nota;
};

int main(void) {
    struct alumno a = {"Ana", 17, 8.5};
    a.nota = 9.25;
    printf("%s, %d años: %.2f\n", a.nombre, a.edad, a.nota);
    printf("%zu bytes\n", sizeof(a));
    return 0;
}
