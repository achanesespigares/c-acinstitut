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

int main(void) {
    struct nodo *lista = nuevo(10, nuevo(30, NULL));
    lista->sig = nuevo(20, lista->sig);
    imprime(lista);
    struct nodo *borrar = lista->sig;
    lista->sig = borrar->sig;
    free(borrar);
    imprime(lista);
    libera(lista);
    return 0;
}
