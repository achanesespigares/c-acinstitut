#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *sig;
};

struct nodo *nuevo(int valor, struct nodo *sig) {
    struct nodo *n = malloc(sizeof *n);
    if (n == NULL)
        exit(1);
    n->valor = valor;
    n->sig = sig;
    return n;
}

int ultimo(struct nodo *lista) {
    struct nodo *p = lista;
    while (p->sig != NULL)
        p = p->sig;
    return p->valor;
}

int main(void) {
    struct nodo *a = nuevo(10, nuevo(20, NULL));
    printf("último: %d\n", ultimo(a));
    struct nodo *vacia = NULL;
    printf("último: %d\n", ultimo(vacia));
    return 0;
}
