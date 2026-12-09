#include <stdio.h>

#define CAP 4

struct cola {
    int datos[CAP];
    int principio;
    int n;
};

void encola(struct cola *c, int valor) {
    if (c->n == CAP)
        return;
    c->datos[(c->principio + c->n) % CAP] = valor;
    c->n++;
}

int desencola(struct cola *c) {
    int valor = c->datos[c->principio];
    c->principio = (c->principio + 1) % CAP;
    c->n--;
    return valor;
}

int main(void) {
    struct cola c = {{0}, 3, 2};
    printf("%d\n", (c.principio + c.n) % CAP);
    c.n = 4;
    encola(&c, 9);
    printf("%d %d %d %d %d\n", c.n, c.datos[0], c.datos[1], c.datos[2], c.datos[3]);
    return 0;
}
