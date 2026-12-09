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

// Borrar un valor: devuelve el árbol (la raíz puede cambiar)
struct arbol *borra(struct arbol *a, int x) {
    if (a == NULL)
        return NULL;
    if (x < a->valor)
        a->izq = borra(a->izq, x);
    else if (x > a->valor)
        a->der = borra(a->der, x);
    else if (a->izq == NULL || a->der == NULL) {
        // ningún hijo o uno: el hijo (o NULL) ocupa su sitio
        struct arbol *hijo = a->izq != NULL ? a->izq : a->der;
        free(a);
        return hijo;
    } else {
        // dos hijos: el mínimo de la derecha ocupa su sitio
        struct arbol *m = a->der;
        while (m->izq != NULL)
            m = m->izq;
        a->valor = m->valor;
        a->der = borra(a->der, m->valor);
    }
    return a;
}

int main(void) {
    int valores[] = {50, 30, 70, 20, 40};
    struct arbol *raiz = NULL;
    for (int i = 0; i < 5; i++)
        raiz = inserta(raiz, valores[i]);
    raiz = borra(raiz, 30);
    en_orden(raiz);
    printf("\n%d %d\n", raiz->izq->valor, raiz->izq->izq->valor);
    raiz = borra(raiz, 50);
    en_orden(raiz);
    printf("\n%d\n", raiz->valor);
    libera(raiz);
    return 0;
}
