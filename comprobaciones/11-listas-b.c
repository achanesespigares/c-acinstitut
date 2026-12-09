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

struct nodo *al_final(struct nodo *lista, int x) {
    struct nodo *n = nuevo(x, NULL);
    if (lista == NULL)
        return n;
    struct nodo *p = lista;
    while (p->sig != NULL)
        p = p->sig;
    p->sig = n;
    return lista;
}

int longitud(const struct nodo *p) {
    int n = 0;
    for (; p != NULL; p = p->sig)
        n++;
    return n;
}

int main(void) {
    struct nodo *lista = NULL;
    lista = al_final(lista, 10);
    lista = al_final(lista, 20);
    lista = al_final(lista, 30);
    imprime(lista);
    imprime(NULL);
    printf("%d %d\n", longitud(lista), longitud(NULL));
    libera(lista);
    return 0;
}
