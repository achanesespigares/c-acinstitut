#include <stdio.h>
#include <stdlib.h>

void saluda(const char *nombre) {
    char *texto = malloc(16);
    if (texto == NULL)
        return;
    snprintf(texto, 16, "Hola, %s", nombre);
    printf("%s\n", texto);
}

int main(void) {
    saluda("Ana");
    saluda("Biel");
    return 0;
}
