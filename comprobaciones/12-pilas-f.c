#include <stdio.h>

int main(void) {
    const char *s = "Hola";
    char pila[16];
    int n = 0;
    for (; *s != '\0'; s++)
        pila[n++] = *s;
    while (n > 0)
        putchar(pila[--n]);
    putchar('\n');
    return 0;
}
