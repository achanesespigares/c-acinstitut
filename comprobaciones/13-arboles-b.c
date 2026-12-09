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

int minimo(const struct arbol *a) {
    while (a->izq != NULL)
        a = a->izq;
    return a->valor;
}

int maximo(const struct arbol *a) {
    while (a->der != NULL)
        a = a->der;
    return a->valor;
}

int cuenta(const struct arbol *a) {
    if (a == NULL)
        return 0;
    return 1 + cuenta(a->izq) + cuenta(a->der);
}

int main(void) {
    int valores[] = {50, 30, 70, 20, 40};
    struct arbol *raiz = NULL;
    for (int i = 0; i < 5; i++)
        raiz = inserta(raiz, valores[i]);
    printf("%d %d %d\n", minimo(raiz), maximo(raiz), cuenta(raiz));
    raiz = inserta(raiz, 50);
    printf("%d %d\n", raiz->der->izq != NULL ? raiz->der->izq->valor : -1, cuenta(raiz));
    libera(raiz);
    printf("%d\n", (1 << 20) - 1);
    return 0;
}
