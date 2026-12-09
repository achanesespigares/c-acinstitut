#include <stdio.h>

int main(void) {
    int dia = 2;
    switch (dia) {
    case 1:
        printf("lunes\n");
        break;
    case 2:
        printf("martes\n");
    case 3:
        printf("miércoles\n");
        break;
    default:
        printf("otro día\n");
    }
    return 0;
}
