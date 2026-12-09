#include <stdio.h>

int main(void) {
    double nota = 7.5;
    if (nota >= 9) {
        printf("Sobresaliente\n");
    } else if (nota >= 7) {
        printf("Notable\n");
    } else if (nota >= 5) {
        printf("Aprobado\n");
    } else {
        printf("Suspenso\n");
    }
    return 0;
}
