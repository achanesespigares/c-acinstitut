#include <stdio.h>
#include <string.h>

int main(void) {
    char s[] = "Hola";
    printf("%s %zu %zu\n", s, sizeof(s), strlen(s));
    s[2] = '\0';
    printf("%s %zu %zu\n", s, sizeof(s), strlen(s));
    return 0;
}
