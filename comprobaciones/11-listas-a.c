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

int suma(const struct nodo *p) {
    int s = 0;
    for (; p != NULL; p = p->sig)
        s += p->valor;
    return s;
}

struct nodo *busca(struct nodo *p, int x) {
    for (; p != NULL; p = p->sig)
        if (p->valor == x)
            return p;
    return NULL;
}

int main(void) {
    struct nodo *lista = nuevo(10, nuevo(20, nuevo(30, NULL)));
    struct nodo *b = busca(lista, 20);
    printf("%d %d %d\n", suma(lista), b != NULL ? b->valor : -1, busca(lista, 99) == NULL);
    return 0;
}
