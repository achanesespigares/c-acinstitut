#include <stdio.h>
#include <string.h>

void saluda(const char *nombre) {
    char copia[8];
    strcpy(copia, nombre);
    printf("Hola, %s\n", copia);
}

int main(int argc, char *argv[]) {
    saluda(argc > 1 ? argv[1] : "Ana");
    return 0;
}
