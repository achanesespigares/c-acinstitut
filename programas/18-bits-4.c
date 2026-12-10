#include <stdio.h>

#define LEER 0b001u
#define ESCRIBIR 0b010u
#define EJECUTAR 0b100u

int main(void) {
    unsigned int permisos = 0;
    permisos = permisos | LEER | ESCRIBIR;
    permisos = permisos & ~ESCRIBIR;
    permisos = permisos ^ EJECUTAR;
    if (permisos & LEER)
        printf("puede leer\n");
    if (!(permisos & ESCRIBIR))
        printf("no puede escribir\n");
    printf("%03b\n", permisos);
    return 0;
}
