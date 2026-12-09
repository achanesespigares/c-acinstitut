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
    struct cola c = {{0}, 0, 0};
    encola(&c, 1);
    encola(&c, 2);
    encola(&c, 3);
    printf("%d ", desencola(&c));
    printf("%d\n", desencola(&c));
    encola(&c, 4);
    encola(&c, 5);
    encola(&c, 6);
    while (c.n > 0)
        printf("%d ", desencola(&c));
    printf("\n");
    return 0;
}
