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
    struct pila p = {NULL};
    push(&p, 1);
    push(&p, 2);
    printf("%d ", pop(&p));
    push(&p, 3);
    printf("%d ", pop(&p));
    printf("%d\n", pop(&p));
    struct cola c = {NULL, NULL};
    encola(&c, 1);
    encola(&c, 2);
    printf("%d ", desencola(&c));
    encola(&c, 3);
    printf("%d ", desencola(&c));
    printf("%d\n", desencola(&c));
    return 0;
}
