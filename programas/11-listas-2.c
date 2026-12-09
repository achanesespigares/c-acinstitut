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

int longitud(const struct nodo *p) {
    int n = 0;
    while (p != NULL) {
        n++;
        p = p->sig;
    }
    return n;
}

void libera(struct nodo *p) {
    while (p != NULL) {
        struct nodo *sig = p->sig;
        free(p);
        p = sig;
    }
}

int main(void) {
    struct nodo *lista = NULL;
    for (int x = 1; x <= 3; x++)
        lista = nuevo(x * 10, lista);
    printf("%d nodos, el primero vale %d\n", longitud(lista), lista->valor);
    libera(lista);
    return 0;
}
