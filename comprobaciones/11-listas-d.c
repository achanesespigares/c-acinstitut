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

// el bucle malo solo se ejecuta con un argumento (./asan mal): sin AddressSanitizer, lo que pase
// depende de lo que glibc escriba en el nodo liberado, y no se puede comprobar
int main(int argc, char *argv[]) {
    (void) argv;
    struct nodo *lista = nuevo(10, nuevo(20, NULL));
    if (argc > 1)
        for (struct nodo *p = lista; p != NULL; p = p->sig)
            free(p);
    printf("liberada\n");
    return 0;
}
