#include <stdio.h>

int main(void) {
    unsigned char p = 200;
    unsigned char q = 100;
    int suma = p + q;
    unsigned char z = p + q;
    printf("%d %d %zu %zu\n", suma, z, sizeof(p + q), sizeof('A'));
    return 0;
}
