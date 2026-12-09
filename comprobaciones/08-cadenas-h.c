#include <stdio.h>
#include <string.h>

int main(void) {
    const char *a = "Hola";
    const char *b = "Hola";
    printf("%d %d\n", a == b, strcmp(a, b) == 0);
    printf("%d\n", "Hola" == "Hola");
    return 0;
}
