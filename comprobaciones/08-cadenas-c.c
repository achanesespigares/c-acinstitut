#include <stdio.h>
#include <string.h>

void mayusculas(char *s) {
    for (; *s != '\0'; s++)
        if (*s >= 'a' && *s <= 'z')
            *s -= 32;
}

int main(void) {
    char t[] = "hola";
    mayusculas(t);
    printf("%s\n", t);
    mayusculas("hola");
    return 0;
}
