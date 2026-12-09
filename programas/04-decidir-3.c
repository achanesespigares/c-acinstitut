#include <stdio.h>

int main(void) {
    double capital = 1000.0;
    for (int t = 1; t <= 3; t++) {
        capital = capital * 1.05;
        printf("Año %d: %.2f\n", t, capital);
    }
    printf("Al final: %.2f\n", capital);
    return 0;
}
