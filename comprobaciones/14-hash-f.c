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

void cuenta(struct entrada *tabla[], const char *palabra) {
    unsigned long i = hash(palabra) % CUBETAS;
    for (struct entrada *e = tabla[i]; e != NULL; e = e->sig)
        if (strcmp(e->clave, palabra) == 0) {
            e->valor++;
            return;
        }
    struct entrada *e = malloc(sizeof(struct entrada));
    if (e == NULL)
        exit(1);
    e->clave = palabra;
    e->valor = 1;
    e->sig = tabla[i];
    tabla[i] = e;
}

void vacia(struct entrada *tabla[]) {
    for (int i = 0; i < CUBETAS; i++)
        while (tabla[i] != NULL) {
            struct entrada *sig = tabla[i]->sig;
            free(tabla[i]);
            tabla[i] = sig;
        }
}

int mas_larga(struct entrada *tabla[]) {
    int maximo = 0;
    for (int i = 0; i < CUBETAS; i++) {
        int largo = 0;
        for (struct entrada *e = tabla[i]; e != NULL; e = e->sig)
            largo++;
        if (largo > maximo)
            maximo = largo;
    }
    return maximo;
}

int main(void) {
    const char *texto[] = {"el", "sol", "y", "el", "mar", "y", "el", "cielo"};
    struct entrada *tabla[CUBETAS] = {NULL};
    for (int i = 0; i < 8; i++)
        cuenta(tabla, texto[i]);
    printf("%d\n", mas_larga(tabla));
    vacia(tabla);
    const char *anagramas[] = {"roma", "amor", "mora", "ramo"};
    for (int i = 0; i < 4; i++)
        cuenta(tabla, anagramas[i]);
    printf("%d\n", mas_larga(tabla));
    vacia(tabla);
    return 0;
}
