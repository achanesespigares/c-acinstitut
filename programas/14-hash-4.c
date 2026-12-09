#include <stdio.h>
#include <stdlib.h>

struct entrada {
    const char *clave;
    int valor;
    struct entrada *sig;
};

struct tabla {
    struct entrada **cubetas;
    int n_cubetas;
    int n;
};

unsigned long hash(const char *s) {
    unsigned long h = 5381;
    while (*s != '\0') {
        h = h * 33 + (unsigned char) *s;
        s++;
    }
    return h;
}

void crece(struct tabla *t) {
    int nuevas = 2 * t->n_cubetas + 1;
    struct entrada **c = calloc(nuevas, sizeof(struct entrada *));
    if (c == NULL)
        exit(1);
    for (int i = 0; i < t->n_cubetas; i++)
        while (t->cubetas[i] != NULL) {
            struct entrada *e = t->cubetas[i];
            t->cubetas[i] = e->sig;
            unsigned long j = hash(e->clave) % nuevas;
            e->sig = c[j];
            c[j] = e;
        }
    free(t->cubetas);
    t->cubetas = c;
    t->n_cubetas = nuevas;
}

void inserta(struct tabla *t, const char *clave, int valor) {
    if (t->n == t->n_cubetas)
        crece(t);
    unsigned long i = hash(clave) % t->n_cubetas;
    struct entrada *e = malloc(sizeof(struct entrada));
    if (e == NULL)
        exit(1);
    e->clave = clave;
    e->valor = valor;
    e->sig = t->cubetas[i];
    t->cubetas[i] = e;
    t->n++;
}

int main(void) {
    struct tabla t = {calloc(3, sizeof(struct entrada *)), 3, 0};
    if (t.cubetas == NULL)
        return 1;
    inserta(&t, "sol", 1);
    inserta(&t, "mar", 2);
    inserta(&t, "luna", 3);
    inserta(&t, "flor", 4);
    printf("%d claves en %d cubetas\n", t.n, t.n_cubetas);
    for (int i = 0; i < t.n_cubetas; i++)
        while (t.cubetas[i] != NULL) {
            struct entrada *sig = t.cubetas[i]->sig;
            free(t.cubetas[i]);
            t.cubetas[i] = sig;
        }
    free(t.cubetas);
    return 0;
}
