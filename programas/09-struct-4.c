#include <stdio.h>

typedef struct {
    char nombre[8];
    double nota;
} Alumno;

int main(void) {
    Alumno clase[3] = {{"Ana", 8.5}, {"Biel", 6.75}, {"Carla", 9.25}};
    const Alumno *mejor = &clase[0];
    for (int i = 1; i < 3; i++)
        if (clase[i].nota > mejor->nota)
            mejor = &clase[i];
    printf("%s: %.2f\n", mejor->nombre, mejor->nota);
    return 0;
}
