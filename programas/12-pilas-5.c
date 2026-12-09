#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *sig;
};

struct pila {
    struct nodo *cima;
};

void push(struct pila *p, int valor) {
    struct nodo *n = malloc(sizeof(struct nodo));
    if (n == NULL)
        exit(1);
    n->valor = valor;
    n->sig = p->cima;
    p->cima = n;
}

int pop(struct pila *p) {
    struct nodo *n = p->cima;
    int valor = n->valor;
    p->cima = n->sig;
    free(n);
    return valor;
}

int main(void) {
    struct pila p = {NULL};
    push(&p, 1);
    printf("%d\n", pop(&p));
    printf("%d\n", pop(&p));
    return 0;
}
