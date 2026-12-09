#include <stdio.h>

int main(void) {
    double notas[] = {6.5, 9.0};
    for (int k = 0; k < 2; k++) {
        double nota = notas[k];
        if (nota >= 9) {
            printf("Sobresaliente\n");
        } else if (nota >= 7) {
            printf("Notable\n");
        } else if (nota >= 5) {
            printf("Aprobado\n");
        } else {
            printf("Suspenso\n");
        }
    }
    return 0;
}
