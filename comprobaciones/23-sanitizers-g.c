#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *copia(const char *s) {
    char *c = malloc(strlen(s) + 1);
    if (c == NULL)
        exit(1);
    strcpy(c, s);
    return c;
}

int main(void) {
    char *a = copia("hola");
    char *b = copia("adiós");
    printf("%s %s\n", a, b);
    free(a);
    return 0;
}
