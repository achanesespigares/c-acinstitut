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

int altura(const struct arbol *a) {
    if (a == NULL)
        return 0;
    int i = altura(a->izq), d = altura(a->der);
    return 1 + (i > d ? i : d);
}

int main(void) {
    struct arbol *bien = NULL, *mal = NULL;
    int mezclados[] = {30, 20, 40, 10, 50};
    for (int i = 0; i < 5; i++) {
        bien = inserta(bien, mezclados[i]);
        mal = inserta(mal, (i + 1) * 10);
    }
    printf("%d %d\n", altura(bien), altura(mal));
    libera(bien);
    libera(mal);
    return 0;
}
