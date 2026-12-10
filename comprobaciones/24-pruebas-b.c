#include <stdio.h>

int cuenta_palabras(const char *s) {
    int n = 0;
    for (int i = 0; s[i] != '\0'; i++)
        if (s[i] != ' ' && (i == 0 || s[i - 1] == ' '))
            n++;
    return n;
}

static int fallos = 0;

static void comprueba(int ok, const char *que) {
    printf("%s %s\n", ok ? "ok    " : "FALLA ", que);
    if (!ok)
        fallos++;
}

#define COMPRUEBA(e) comprueba((e), #e)

int main(void) {
    COMPRUEBA(cuenta_palabras("hola") == 1);
    COMPRUEBA(cuenta_palabras("hola mundo") == 2);
    COMPRUEBA(cuenta_palabras("") == 0);
    COMPRUEBA(cuenta_palabras("hola  mundo") == 2);
    COMPRUEBA(cuenta_palabras(" hola ") == 1);
    printf("%d fallos\n", fallos);
    return fallos != 0;
}
