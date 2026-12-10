#include <stdio.h>
#include <stdlib.h>

#define CAP 16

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

int main(void) {
    size_t tam;
    char *texto = lee_todo("mancha.txt", &tam);
    if (texto == NULL)
        return 1;
    printf("%zu bytes: %.*s", tam, (int) tam, texto);
    free(texto);
    return 0;
}
