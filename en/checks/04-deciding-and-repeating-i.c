#include <stdio.h>

int main(void) {
    int day = 2;
    switch (day) {
    case 2:
        printf("Tuesday\n");
        [[fallthrough]];
    case 3:
        printf("Wednesday\n");
        break;
    }
    printf("%.2f %.2f\n", 1157.625, 0.125);
    return 0;
}
