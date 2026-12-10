#include <stdio.h>

int main(void) {
    int notas[4] = {7, 8, 9, 9};
    int suma = 0;
    for (int i = 0; i < 4; i++)
        suma = suma + notas[i];
    double media = suma / 4;
    printf("media = %.2f\n", media);
    return 0;
}
