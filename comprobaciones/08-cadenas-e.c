#include <stdio.h>
#include <string.h>

int main(void) {
    const char *nombre = "Tony";
    char saludo[32];
    snprintf(saludo, sizeof(saludo), "%s, %s", "Hola", nombre);
    printf("%s\n", saludo);
    return 0;
}
