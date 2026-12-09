#include <stdio.h>

struct alumno {
    char nombre[12];
    int edad;
    double nota;
};

void sube_copia(struct alumno a) {
    a.nota = a.nota + 1;
}

void sube(struct alumno *p) {
    p->nota = p->nota + 1;
}

int main(void) {
    struct alumno ana = {"Ana", 17, 8.5};
    sube_copia(ana);
    printf("%.2f\n", ana.nota);
    sube(&ana);
    printf("%.2f\n", ana.nota);
    return 0;
}
