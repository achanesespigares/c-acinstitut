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

int esta(const struct arbol *a, int x) {
    while (a->valor != x && a != NULL)
        a = x < a->valor ? a->izq : a->der;
    return a != NULL;
}

int main(void) {
    struct arbol *raiz = inserta(inserta(NULL, 50), 30);
    printf("%d\n", esta(raiz, 30));
    printf("%d\n", esta(raiz, 40));
    libera(raiz);
    return 0;
}
