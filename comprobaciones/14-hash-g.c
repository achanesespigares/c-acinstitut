#include <stdio.h>
#include <string.h>

#define CUBETAS 7

static const char BORRADO[] = "";

unsigned long hash(const char *s) {
    unsigned long h = 5381;
    while (*s != '\0') {
        h = h * 33 + (unsigned char) *s;
        s++;
    }
    return h;
}

void inserta(const char *tabla[], const char *clave) {
    unsigned long i = hash(clave) % CUBETAS;
    while (tabla[i] != NULL && tabla[i] != BORRADO)
        i = (i + 1) % CUBETAS;
    tabla[i] = clave;
}

int esta(const char *tabla[], const char *clave) {
    unsigned long i = hash(clave) % CUBETAS;
    while (tabla[i] != NULL) {
        if (tabla[i] != BORRADO && strcmp(tabla[i], clave) == 0)
            return 1;
        i = (i + 1) % CUBETAS;
    }
    return 0;
}

void borra(const char *tabla[], const char *clave) {
    unsigned long i = hash(clave) % CUBETAS;
    while (tabla[i] != NULL) {
        if (tabla[i] != BORRADO && strcmp(tabla[i], clave) == 0) {
            tabla[i] = BORRADO;
            return;
        }
        i = (i + 1) % CUBETAS;
    }
}

int main(void) {
    const char *tabla[CUBETAS] = {NULL};
    inserta(tabla, "sol");
    inserta(tabla, "sal");
    inserta(tabla, "agua");
    borra(tabla, "sal");
    printf("agua: %d, sal: %d\n", esta(tabla, "agua"), esta(tabla, "sal"));
    inserta(tabla, "casa");
    printf("casa: %d, en la casilla 6: %s\n", esta(tabla, "casa"), tabla[6]);
    return 0;
}
