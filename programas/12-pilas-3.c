#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *sig;
};

struct cola {
    struct nodo *primero;
    struct nodo *ultimo;
};

void encola(struct cola *c, int valor) {
    struct nodo *n = malloc(sizeof(struct nodo));
    if (n == NULL)
        exit(1);
    n->valor = valor;
    n->sig = NULL;
    if (c->ultimo == NULL)
        c->primero = n;
    else
        c->ultimo->sig = n;
    c->ultimo = n;
}

int desencola(struct cola *c) {
    struct nodo *n = c->primero;
    int valor = n->valor;
    c->primero = n->sig;
    if (c->primero == NULL)
        c->ultimo = NULL;
    free(n);
    return valor;
}

int main(void) {
    struct cola c = {NULL, NULL};
    for (int i = 1; i <= 3; i++)
        encola(&c, i);
    while (c.primero != NULL)
        printf("%d ", desencola(&c));
    printf("\n");
    return 0;
}
