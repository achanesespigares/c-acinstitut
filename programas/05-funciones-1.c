#include <stdio.h>

double media(double a, double b, double c) {
    return (a + b + c) / 3;
}

int main(void) {
    double m = media(7, 8, 8);
    printf("%.2f\n", m);
    return 0;
}
