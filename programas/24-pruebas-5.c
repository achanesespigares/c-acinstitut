#include <stdio.h>
#include <stdlib.h>

int contiene(const int *v, int n, int x) {
    for (int i = 0; i <= n; i++)
        if (v[i] == x)
            return 1;
    return 0;
}

static int fallos = 0;

static void comprueba(int ok, const char *que) {
    printf("%s %s\n", ok ? "ok    " : "FALLA ", que);
    if (!ok)
        fallos++;
}

#define COMPRUEBA(e) comprueba((e), #e)

int main(void) {
    int *v = malloc(3 * sizeof(int));
    if (v == NULL)
        return 1;
    v[0] = 10;
    v[1] = 20;
    v[2] = 30;
    COMPRUEBA(contiene(v, 3, 20) == 1);
    COMPRUEBA(contiene(v, 3, 99) == 0);
    free(v);
    printf("%d fallos\n", fallos);
    return fallos != 0;
}
