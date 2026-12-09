#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *sig;
};

struct nodo *nuevo(int valor, struct nodo *sig) {
    struct nodo *n = malloc(sizeof(struct nodo));
    if (n == NULL)
        exit(1);
    n->valor = valor;
    n->sig = sig;
    return n;
}

void imprime(const struct nodo *p) {
    for (; p != NULL; p = p->sig)
        printf("%d ", p->valor);
    printf("\n");
}

void libera(struct nodo *p) {
    while (p != NULL) {
        struct nodo *sig = p->sig;
        free(p);
        p = sig;
    }
}

void borra(struct nodo **p, int x) {
    while (*p != NULL && (*p)->valor != x)
        p = &(*p)->sig;
    if (*p != NULL) {
        struct nodo *b = *p;
        *p = b->sig;
        free(b);
    }
}

int tiene_ciclo(const struct nodo *p) {
    const struct nodo *lento = p, *rapido = p;
    while (rapido != NULL && rapido->sig != NULL) {
        lento = lento->sig;
        rapido = rapido->sig->sig;
        if (lento == rapido)
            return 1;
    }
    return 0;
}

int main(void) {
    struct nodo *lista = nuevo(10, nuevo(20, nuevo(30, nuevo(40, NULL))));
    borra(&lista, 10);
    borra(&lista, 30);
    borra(&lista, 99);
    imprime(lista);
    printf("%d\n", tiene_ciclo(lista));
    lista->sig->sig = lista;
    printf("%d\n", tiene_ciclo(lista));
    lista->sig->sig = NULL;
    libera(lista);
    return 0;
}
