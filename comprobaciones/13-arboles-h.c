#include <limits.h>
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

int es_busqueda(const struct arbol *a, long min, long max) {
    if (a == NULL)
        return 1;
    if (a->valor < min || a->valor > max)
        return 0;
    return es_busqueda(a->izq, min, a->valor - 1L) && es_busqueda(a->der, a->valor, max);
}

int main(void) {
    int valores[] = {50, 30, 70, 20, 40};
    struct arbol *raiz = NULL;
    for (int i = 0; i < 5; i++)
        raiz = inserta(raiz, valores[i]);
    printf("%d\n", es_busqueda(raiz, INT_MIN, INT_MAX));
    raiz->izq->der->valor = 60;
    int con_hijos = raiz->izq->valor < raiz->valor && raiz->izq->der->valor > raiz->izq->valor;
    printf("%d %d\n", con_hijos, es_busqueda(raiz, INT_MIN, INT_MAX));
    raiz->valor = INT_MIN;
    raiz->izq->valor = 5;
    printf("%d\n", es_busqueda(raiz, INT_MIN, INT_MAX));
    libera(raiz);
    return 0;
}
