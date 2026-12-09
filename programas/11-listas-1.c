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
    struct nodo *c = nuevo(30, NULL);
    struct nodo *b = nuevo(20, c);
    struct nodo *a = nuevo(10, b);
    for (struct nodo *p = a; p != NULL; p = p->sig)
        printf("%d ", p->valor);
    printf("\n");
    free(a);
    free(b);
    free(c);
    return 0;
}
