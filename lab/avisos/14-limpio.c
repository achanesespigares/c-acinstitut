#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdbool.h>

struct nodo { int valor; struct nodo *sig; };
typedef struct { double x, y; } punto;
enum dia { LUNES, MARTES };

static int contador;

static int doble(int x) { return 2 * x; }

int cuenta(const char *s, char c) {
    int n = 0;
    while (*s) {
        if (*s == c) n++;
        s++;
    }
    return n;
}

int signo(int x) {
    if (x > 0) return 1;
    if (x < 0) return -1;
    return 0;
}

int nombre_dia(enum dia d) {
    switch (d) {
    case LUNES: return 1;
    case MARTES: return 2;
    }
    return 0;
}

int main(int argc, char **argv) {
    int c;
    size_t n = sizeof(int);
    long l = 3;
    unsigned long ul = 4;
    long long ll = 5;
    char buf[32];
    punto p = {1.0, 2.0};
    struct nodo *lista = NULL;
    bool b = true;
    float f = 1.5f;
    for (int i = 0; i < 3; i++) {
        struct nodo *nuevo = malloc(sizeof *nuevo);
        if (!nuevo) return 1;
        nuevo->valor = i;
        nuevo->sig = lista;
        lista = nuevo;
    }
    while (lista) {
        struct nodo *sig = lista->sig;
        free(lista);
        lista = sig;
    }
    snprintf(buf, sizeof buf, "%d-%s", 3, "ab");
    printf("%zu %ld %lu %lld %s %f %f %d %d\n", n, l, ul, ll, buf, p.x, f, b, argc);
    printf("%c %5.2f %-8s %08x %p %%\n", 'a', p.y, argv[0], 255u, (void *) &c);
    fprintf(stderr, "%d\n", contador + doble(2) + cuenta("hola", 'o') + signo(-2) + nombre_dia(LUNES));
    c = getchar();
    while ((c = getchar()) != EOF && c != '\n') putchar(c);
    if ((c = 3)) puts("tres");
    unsigned u = 3;
    if (u > 0 && n == 4) puts("ok");
    for (size_t i = 0; i < n; i++) putchar('.');
    int a[3] = {0};
    printf("%zu\n", sizeof(a) / sizeof(a[0]));
    return EXIT_SUCCESS;
}
