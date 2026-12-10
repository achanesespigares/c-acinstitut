#include <stdio.h>

int es_bisiesto(int a) {
    if (a % 200 == 0)
        return 1;
    if (a % 100 == 0)
        return 0;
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
    COMPRUEBA(es_bisiesto(2200) == 0);
    printf("%d fallos\n", fallos);
    return fallos != 0;
}
