#include <stdio.h>

#define CUADRADO(x) x * x

int visitas = 0;

void visita(void) {
    visitas = visitas + 1;
}

int main(void) {
    visita();
    visita();
    printf("%d %d\n", CUADRADO(1 + 2), visitas);
    return 0;
}
