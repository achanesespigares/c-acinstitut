#include <stdio.h>

struct alumno {
    char nombre[12];
    int edad;
    double nota;
};

void cumple_copia(struct alumno a) {
    a.edad = a.edad + 1;
}

void cumple(struct alumno *p) {
    p->edad = p->edad + 1;
}

int main(void) {
    struct alumno ana = {"Ana", 17, 8.5};
    cumple_copia(ana);
    printf("%d\n", ana.edad);
    cumple(&ana);
    printf("%d\n", ana.edad);
    return 0;
}
