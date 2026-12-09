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
    e->clave = strdup(palabra);
    if (e->clave == NULL)
        exit(1);
    e->valor = 1;
    e->sig = tabla[i];
    tabla[i] = e;
}

void vacia(struct entrada *tabla[]) {
    for (int i = 0; i < CUBETAS; i++)
        while (tabla[i] != NULL) {
            struct entrada *sig = tabla[i]->sig;
            free((char *) tabla[i]->clave);
            free(tabla[i]);
            tabla[i] = sig;
        }
}

int main(void) {
    const char *frase = "el sol y el mar y el cielo";
    struct entrada *tabla[CUBETAS] = {NULL};
    char palabra[16];
    int leidos;
    while (sscanf(frase, "%15s%n", palabra, &leidos) == 1) {
        cuenta(tabla, palabra);
        frase += leidos;
    }
    for (int i = 0; i < CUBETAS; i++)
        for (struct entrada *e = tabla[i]; e != NULL; e = e->sig)
            printf("%s %d\n", e->clave, e->valor);
    vacia(tabla);
    return 0;
}
