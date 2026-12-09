#include <stdio.h>

int main(void) {
    int dia = 2;
    switch (dia) {
    case 2:
        printf("martes\n");
        [[fallthrough]];
    case 3:
        printf("miércoles\n");
        break;
    }
    printf("%.2f %.2f\n", 1157.625, 0.125);
    return 0;
}
