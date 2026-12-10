#include <stdio.h>

int contador = 0;

int siguiente(void) {
    contador = contador + 1;
    return contador;
}

int main(void) {
    printf("%d %d\n", siguiente(), siguiente());
    return 0;
}
