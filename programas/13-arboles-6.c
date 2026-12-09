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

void por_niveles(const struct arbol *raiz, const struct arbol *cola[]) {
    int primero = 0, ultimo = 0;
    if (raiz != NULL)
        cola[ultimo++] = raiz;
    while (primero < ultimo) {
        const struct arbol *a = cola[primero++];
        printf("%d ", a->valor);
        if (a->izq != NULL)
            cola[ultimo++] = a->izq;
        if (a->der != NULL)
            cola[ultimo++] = a->der;
    }
    printf("\n");
}

int main(void) {
    int valores[] = {50, 30, 70, 20, 40, 60};
    const struct arbol *cola[8] = {NULL};
    struct arbol *raiz = NULL;
    for (int i = 0; i < 6; i++)
        raiz = inserta(raiz, valores[i]);
    por_niveles(raiz, cola);
    libera(raiz);
    return 0;
}
