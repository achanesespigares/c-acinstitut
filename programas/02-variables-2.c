#include <stdio.h>

int main(void) {
    char letra = 'A';
    short pequeno = 1000;
    int edad = 17;
    long poblacion = 1'702'814;
    float precio = 2.5f;
    double pi = 3.141592653589793;
    bool aprobado = true;
    printf("%c %d %d %ld\n", letra, pequeno, edad, poblacion);
    printf("%.2f %.15f %d\n", precio, pi, aprobado);
    return 0;
}
