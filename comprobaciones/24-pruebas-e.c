#include <stdio.h>
#include <stdlib.h>

int punto_medio(int a, int b) {
    return a + (b - a) / 2;
}

static int fallos = 0;

static void comprueba(int ok, const char *que) {
    printf("%s %s\n", ok ? "ok    " : "FALLA ", que);
    if (!ok)
        fallos++;
}

#define COMPRUEBA(e) comprueba((e), #e)

int main(void) {
    COMPRUEBA(punto_medio(2, 8) == 5);
    COMPRUEBA(punto_medio(-4, 4) == 0);
    srand(1);
    int malos = 0;
    for (int k = 0; k < 1000; k++) {
        int a = rand(), b = rand();
        int m = punto_medio(a, b);
        int menor = a < b ? a : b, mayor = a < b ? b : a;
        if (m < menor || m > mayor)
            malos++;
    }
    COMPRUEBA(malos == 0);
    printf("%d de 1000 al azar mal\n", malos);
    printf("%d fallos\n", fallos);
    return fallos != 0;
}
