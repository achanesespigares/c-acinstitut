#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *copy(const char *s) {
    char *c = malloc(strlen(s) + 1);
    if (c == NULL)
        exit(1);
    strcpy(c, s);
    return c;
}

int main(void) {
    char *a = copy("soup");
    char *b = copy("purée");
    printf("%s %s\n", a, b);
    free(a);
    return 0;
}
