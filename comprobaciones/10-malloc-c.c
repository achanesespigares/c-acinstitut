#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *copia(const char *s) {
    char *c = malloc(strlen(s) + 1);
    if (c != NULL)
        strcpy(c, s);
    return c;
}

int main(void) {
    char *c = copia("Barcelona");
    if (c == NULL)
        return 1;
    printf("%s %zu\n", c, strlen(c) + 1);
    free(c);
    return 0;
}
