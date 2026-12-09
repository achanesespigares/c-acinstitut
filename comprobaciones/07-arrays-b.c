#include <stdio.h>

int main(void) {
    double precios[] = {1.5, 2.25, 0.8, 3.0};
    printf("%zu %zu\n", sizeof(precios), sizeof(precios) / sizeof(precios[0]));
    return 0;
}
