#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CUBETAS 7

struct entrada {
    const char *clave;
    struct entrada *sig;
};

unsigned long suma(const char *s) {
    unsigned long h = 0;
    while (*s != '\0') {
        h = h + (unsigned char) *s;
        s++;
    }
    return h;
}

void inserta(struct entrada *tabla[], const char *clave) {
    unsigned long i = suma(clave) % CUBETAS;
    struct entrada *e = malloc(sizeof(struct entrada));
    if (e == NULL)
        exit(1);
    e->clave = clave;
    e->sig = tabla[i];
    tabla[i] = e;
}

int comparaciones(struct entrada *tabla[], const char *clave) {
    int veces = 0;
    for (struct entrada *e = tabla[suma(clave) % CUBETAS]; e != NULL; e = e->sig) {
        veces++;
        if (strcmp(e->clave, clave) == 0)
            break;
    }
    return veces;
}

void vacia(struct entrada *tabla[]) {
    for (int i = 0; i < CUBETAS; i++)
        while (tabla[i] != NULL) {
            struct entrada *sig = tabla[i]->sig;
            free(tabla[i]);
            tabla[i] = sig;
        }
}

int main(void) {
    const char *claves[] = {"roma", "amor", "mora", "ramo"};
    struct entrada *tabla[CUBETAS] = {NULL};
    for (int i = 0; i < 4; i++)
        inserta(tabla, claves[i]);
    printf("roma: cubeta %lu, %d comparaciones\n",
           suma("roma") % CUBETAS, comparaciones(tabla, "roma"));
    vacia(tabla);
    return 0;
}
