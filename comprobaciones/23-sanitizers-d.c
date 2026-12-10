#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *copia(const char *s) {
    char *c = malloc(strlen(s));
    if (c == NULL)
        exit(1);
    strcpy(c, s);
    return c;
}

int main(void) {
    char *a = copia("hola");
    printf("%s\n", a);
    free(a);
    return 0;
}
