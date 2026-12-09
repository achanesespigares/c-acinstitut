#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *sig;
};

struct nodo *nuevo(int valor, struct nodo *sig) {
    struct nodo *n = malloc(sizeof(struct nodo));
    if (n == NULL)
        exit(1);
    n->valor = valor;
    n->sig = sig;
    return n;
}

void imprime(const struct nodo *p) {
    for (; p != NULL; p = p->sig)
        printf("%d ", p->valor);
    printf("\n");
}

void libera(struct nodo *p) {
    while (p != NULL) {
        struct nodo *sig = p->sig;
        free(p);
        p = sig;
    }
}

struct nodo *invierte(struct nodo *p) {
    struct nodo *previo = NULL;
    while (p != NULL) {
        struct nodo *sig = p->sig;
        p->sig = previo;
        previo = p;
        p = sig;
    }
    return previo;
}

int main(void) {
    struct nodo *lista = nuevo(10, nuevo(20, nuevo(30, NULL)));
    lista = invierte(lista);
    imprime(lista);
    libera(lista);
    return 0;
}
