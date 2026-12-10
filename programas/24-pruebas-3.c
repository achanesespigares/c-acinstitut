#include <assert.h>
#include <stdio.h>

int media(const int *v, int n) {
    assert(n > 0);
    int suma = 0;
    for (int i = 0; i < n; i++)
        suma = suma + v[i];
    return suma / n;
}

static int fallos = 0;

static void comprueba(int ok, const char *que) {
    printf("%s %s\n", ok ? "ok    " : "FALLA ", que);
    if (!ok)
        fallos++;
}

#define COMPRUEBA(e) comprueba((e), #e)

int main(void) {
    int notas[4] = {6, 8, 9, 9};
    COMPRUEBA(media(notas, 4) == 8);
    COMPRUEBA(media(notas, 1) == 6);
    COMPRUEBA(media(notas, 0) == 0);
    printf("%d fallos\n", fallos);
    return fallos != 0;
}
