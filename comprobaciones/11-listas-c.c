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

int main(void) {
    struct nodo *a = nuevo(1, NULL);
    struct nodo *b = nuevo(2, NULL);
    printf("%zu %td\n", sizeof(struct nodo), (char *) b - (char *) a);
    free(a);
    free(b);
    return 0;
}
