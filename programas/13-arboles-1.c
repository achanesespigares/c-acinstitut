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

int main(void) {
    int valores[] = {50, 30, 70, 20, 40};
    struct arbol *raiz = NULL;
    for (int i = 0; i < 5; i++)
        raiz = inserta(raiz, valores[i]);
    printf("%d %d %d\n", raiz->valor, raiz->izq->valor, raiz->der->valor);
    libera(raiz);
    return 0;
}
