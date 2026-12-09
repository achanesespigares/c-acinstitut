#include <stdio.h>

int main(void) {
    int n_cubetas = 3, crecimientos = 0;
    for (int n = 0; n < 1000; n++)
        if (n == n_cubetas) {
            n_cubetas = 2 * n_cubetas + 1;
            crecimientos++;
        }
    printf("%d %d %.2f\n", crecimientos, n_cubetas, 1000.0 / n_cubetas);
    printf("%.1f\n", 1000.0 / 7);
    return 0;
}
