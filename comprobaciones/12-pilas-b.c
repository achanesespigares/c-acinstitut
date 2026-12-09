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

int pop_seguro(struct pila *p, int *valor) {
    if (p->cima == NULL)
        return 0;
    *valor = pop(p);
    return 1;
}

void vacia(struct pila *p) {
    while (p->cima != NULL)
        pop(p);
}

int main(void) {
    struct pila p = {NULL};
    int v = -1;
    push(&p, 7);
    int r1 = pop_seguro(&p, &v);
    printf("%d %d\n", r1, v);
    int r2 = pop_seguro(&p, &v);
    printf("%d %d\n", r2, v);
    push(&p, 1);
    push(&p, 2);
    push(&p, 3);
    vacia(&p);
    printf("%d\n", p.cima == NULL);
    return 0;
}
