#include <stdio.h>

int main(void) {
    char s[] = "Hola";
    char *p = "Hola";
    s[0] = 'h';
    printf("%s\n", s);
    p[0] = 'h';
    printf("%s\n", p);
    return 0;
}
