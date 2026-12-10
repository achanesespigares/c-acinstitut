#include <stdio.h>

const int limite = 10;
int maximo = 10;

int main(void) {
    int *p = &maximo;
    *p = 20;
    printf("maximo = %d\n", maximo);
    p = (int *) &limite;
    *p = 20;
    printf("limite = %d\n", limite);
    return 0;
}
