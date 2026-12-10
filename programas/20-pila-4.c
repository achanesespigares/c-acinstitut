#include <stdio.h>
#include <string.h>

void saluda(const char *nombre) {
    char copia[8];
    strcpy(copia, nombre);
    printf("Hola, %s\n", copia);
}

int main(void) {
    saluda("Ana");
    return 0;
}
