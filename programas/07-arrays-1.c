#include <stdio.h>

int main(void) {
    int notas[5] = {7, 8, 8, 6, 9};
    int suma = 0;
    for (int i = 0; i < 5; i++)
        suma += notas[i];
    printf("Media: %.1f\n", (double) suma / 5);
    return 0;
}
