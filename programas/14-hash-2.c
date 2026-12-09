#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CUBETAS 7

struct entrada {
    const char *clave;
    int valor;
    struct entrada *sig;
};

unsigned long hash(const char *s) {
    unsigned long h = 5381;
    while (*s != '\0') {
        h = h * 33 + (unsigned char) *s;
        s++;
    }
    return h;
}

void inserta(struct entrada *tabla[], const char *clave, int valor) {
    unsigned long i = hash(clave) % CUBETAS;
    struct entrada *e = malloc(sizeof(struct entrada));
    if (e == NULL)
        exit(1);
    e->clave = clave;
    e->valor = valor;
    e->sig = tabla[i];
    tabla[i] = e;
}

struct entrada *busca(struct entrada *tabla[], const char *clave) {
    struct entrada *e = tabla[hash(clave) % CUBETAS];
    while (e != NULL && strcmp(e->clave, clave) != 0)
        e = e->sig;
    return e;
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
    struct entrada *tabla[CUBETAS] = {NULL};
    inserta(tabla, "sol", 1);
    inserta(tabla, "mar", 2);
    inserta(tabla, "luna", 3);
    inserta(tabla, "sal", 4);
    struct entrada *e = busca(tabla, "sol");
    printf("sol: %d\n", e != NULL ? e->valor : 0);
    e = busca(tabla, "rio");
    printf("rio: %s\n", e != NULL ? "está" : "no está");
    vacia(tabla);
    return 0;
}
