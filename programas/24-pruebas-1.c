#include <stdio.h>

int es_bisiesto(int a) {
    return a % 4 == 0;
}

static int fallos = 0;

static void comprueba(int ok, const char *que) {
    printf("%s %s\n", ok ? "ok    " : "FALLA ", que);
    if (!ok)
        fallos++;
}

#define COMPRUEBA(e) comprueba((e), #e)

int main(void) {
    COMPRUEBA(es_bisiesto(2024) == 1);
    COMPRUEBA(es_bisiesto(2023) == 0);
    COMPRUEBA(es_bisiesto(1900) == 0);
    COMPRUEBA(es_bisiesto(2000) == 1);
    printf("%d fallos\n", fallos);
    return fallos != 0;
}
