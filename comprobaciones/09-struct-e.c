#include <stdio.h>

enum dia { LUNES, MARTES, MIERCOLES, JUEVES, VIERNES };

int main(void) {
    enum dia hoy = MIERCOLES;
    printf("%d %zu\n", hoy, sizeof(enum dia));
    return 0;
}
