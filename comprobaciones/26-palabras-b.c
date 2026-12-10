#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CAP 4096
#define LARGA 64
#define INICIAL 1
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

char *lee_todo(const char *nombre, size_t *tam) {
    FILE *f = fopen(nombre, "rb");
    if (f == NULL)
        return NULL;
    size_t cap = CAP, n = 0, leidos;
    char *t = malloc(cap);
    while (t != NULL && (leidos = fread(t + n, 1, cap - n, f)) > 0) {
        n += leidos;
        if (n == cap) {
            cap *= 2;
            char *mas = realloc(t, cap);
            if (mas == NULL)
                free(t);
            t = mas;
        }
    }
    fclose(f);
    *tam = n;
    return t;
}

int letra(const unsigned char *s, size_t i, size_t tam) {
    if ((s[i] >= 'a' && s[i] <= 'z') || (s[i] >= 'A' && s[i] <= 'Z'))
        return 1;
    if (s[i] == 0xC3 && i + 1 < tam && s[i + 1] >= 0x80 && s[i + 1] <= 0xBF &&
        s[i + 1] != 0x97 && s[i + 1] != 0xB7)
        return 2;
    return 0;
}

size_t palabra(const unsigned char *s, size_t tam, size_t *i, char *pal) {
    while (*i < tam && letra(s, *i, tam) == 0)
        (*i)++;
    size_t n = 0;
    int k;
    while (*i < tam && (k = letra(s, *i, tam)) > 0) {
        if (n + k < LARGA) {
            pal[n] = s[*i];
            if (k == 1 && s[*i] <= 'Z')
                pal[n] += 'a' - 'A';
            if (k == 2) {
                pal[n + 1] = s[*i + 1];
                if (s[*i + 1] <= 0x9E)
                    pal[n + 1] += 0x20;
            }
            n += k;
        }
        *i += k;
    }
    pal[n] = '\0';
    return n;
}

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

int compara(const void *a, const void *b) {
    const struct entrada *x = *(struct entrada *const *) a;
    const struct entrada *y = *(struct entrada *const *) b;
    if (x->valor != y->valor)
        return x->valor < y->valor ? 1 : -1;
    return strcmp(x->clave, y->clave);
}

long veces(struct tabla *t, const char *pal) {
    for (struct entrada *e = t->cubetas[hash(pal) % t->ncubetas]; e != NULL; e = e->sig)
        if (strcmp(e->clave, pal) == 0)
            return e->valor;
    return 0;
}

int main(void) {
    size_t tam;
    char *texto = lee_todo("quijote.txt", &tam);
    if (texto == NULL) {
        printf("No se puede leer quijote.txt\n");
        return 1;
    }
    struct tabla t = {calloc(INICIAL, sizeof(struct entrada *)), INICIAL, 0};
    if (t.cubetas == NULL)
        return 1;
    char pal[LARGA];
    size_t i = 0;
    long total = 0;
    while (palabra((const unsigned char *) texto, tam, &i, pal) > 0) {
        cuenta(&t, pal);
        total++;
    }
    struct entrada **todas = malloc(t.n * sizeof(struct entrada *));
    if (todas == NULL)
        return 1;
    size_t k = 0;
    for (size_t c = 0; c < t.ncubetas; c++)
        for (struct entrada *e = t.cubetas[c]; e != NULL; e = e->sig)
            todas[k++] = e;
    qsort(todas, t.n, sizeof(struct entrada *), compara);
    printf("%ld palabras, %zu distintas\n", total, t.n);
    for (size_t j = 0; j < 10 && j < t.n; j++)
        printf("%7ld %s\n", todas[j]->valor, todas[j]->clave);
    const char *nombres[] = {"quijote", "sancho", "dulcinea", "rocinante"};
    for (int j = 0; j < 4; j++)
        printf("%s: %ld\n", nombres[j], veces(&t, nombres[j]));
    free(todas);
    vacia(&t);
    free(texto);
    return 0;
}
