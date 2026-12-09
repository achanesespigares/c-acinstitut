#include <stdio.h>
#include <stdlib.h>

struct arbol {
    int valor;
    struct arbol *izq;
    struct arbol *der;
};

struct arbol *inserta(struct arbol *a, int valor) {
    if (a == NULL) {
        struct arbol *n = malloc(sizeof(struct arbol));
        if (n == NULL)
            exit(1);
        n->valor = valor;
        n->izq = NULL;
        n->der = NULL;
        return n;
    }
    if (valor < a->valor)
        a->izq = inserta(a->izq, valor);
    else
        a->der = inserta(a->der, valor);
    return a;
}

void libera(struct arbol *a) {
    if (a == NULL)
        return;
    libera(a->izq);
    libera(a->der);
    free(a);
}

void en_orden(const struct arbol *a) {
    if (a == NULL)
        return;
    en_orden(a->izq);
    printf("%d ", a->valor);
    en_orden(a->der);
}

int altura(const struct arbol *a) {
    if (a == NULL)
        return 0;
    int i = altura(a->izq), d = altura(a->der);
    return 1 + (i > d ? i : d);
}

int main(void) {
    int valores[] = {8, 3, 10, 1, 6, 14, 4};
    struct arbol *raiz = NULL;
    for (int i = 0; i < 7; i++)
        raiz = inserta(raiz, valores[i]);
    en_orden(raiz);
    printf("\n%d %d %d %d\n", altura(raiz), raiz->izq->der->izq->valor, raiz->der->der->valor, raiz->izq->izq->valor);
    libera(raiz);
    return 0;
}
