#include <stdio.h>

int main(void) {
    unsigned int numeros[] = {1, 6, 8, 64, 96};
    for (int i = 0; i < 5; i++) {
        unsigned int n = numeros[i];
        printf("%u: %s, %s\n", n, (n & 1) ? "impar" : "par",
               (n & (n - 1)) == 0 ? "potencia de 2" : "no es potencia de 2");
    }
    return 0;
}
