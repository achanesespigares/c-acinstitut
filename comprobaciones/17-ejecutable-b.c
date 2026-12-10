#include <stdio.h>
#include <stdlib.h>

const int limite = 10;
int total = 7;
int cero;

int doble(int x) {
    return 2 * x;
}

int main(void) {
    int local = 1;
    const char *texto = "hola";
    int (*f)(int) = doble;
    int *bloque = malloc(sizeof(int));
    if (bloque == NULL)
        return 1;
    *bloque = f(total + local);
    printf("%d %s %d %d\n", *bloque, texto, limite, cero);
    free(bloque);
    return 0;
}
