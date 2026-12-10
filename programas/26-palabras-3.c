#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CRECE 1

struct entrada {
    char *clave;
    long valor;
    struct entrada *sig;
};

struct tabla {
    struct entrada **cubetas;
    size_t ncubetas;
    size_t n;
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
    size_t nuevas = 2 * t->ncubetas;
    struct entrada **c = calloc(nuevas, sizeof(struct entrada *));
    if (c == NULL)
        exit(1);
    for (size_t i = 0; i < t->ncubetas; i++) {
        struct entrada *e = t->cubetas[i];
        while (e != NULL) {
            struct entrada *sig = e->sig;
            size_t j = hash(e->clave) % nuevas;
            e->sig = c[j];
            c[j] = e;
            e = sig;
        }
    }
    free(t->cubetas);
    t->cubetas = c;
    t->ncubetas = nuevas;
}

void cuenta(struct tabla *t, const char *pal) {
    size_t i = hash(pal) % t->ncubetas;
    for (struct entrada *e = t->cubetas[i]; e != NULL; e = e->sig)
        if (strcmp(e->clave, pal) == 0) {
            e->valor++;
            return;
        }
    struct entrada *e = malloc(sizeof(struct entrada));
    if (e == NULL || (e->clave = strdup(pal)) == NULL)
        exit(1);
    e->valor = 1;
    e->sig = t->cubetas[i];
    t->cubetas[i] = e;
    t->n++;
    if (CRECE && t->n > t->ncubetas)
        crece(t);
}

void vacia(struct tabla *t) {
    for (size_t i = 0; i < t->ncubetas; i++)
        while (t->cubetas[i] != NULL) {
            struct entrada *sig = t->cubetas[i]->sig;
            free(t->cubetas[i]->clave);
            free(t->cubetas[i]);
            t->cubetas[i] = sig;
        }
    free(t->cubetas);
}

int main(void) {
    const char *texto[] = {"el", "sol", "y", "el", "mar", "y", "el", "cielo"};
    struct tabla t = {calloc(1, sizeof(struct entrada *)), 1, 0};
    if (t.cubetas == NULL)
        return 1;
    for (int i = 0; i < 8; i++)
        cuenta(&t, texto[i]);
    printf("%zu cubetas, %zu palabras\n", t.ncubetas, t.n);
    for (size_t i = 0; i < t.ncubetas; i++)
        for (struct entrada *e = t.cubetas[i]; e != NULL; e = e->sig)
            printf("cubeta %zu: %s %ld\n", i, e->clave, e->valor);
    vacia(&t);
    return 0;
}
