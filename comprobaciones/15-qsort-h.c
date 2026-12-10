#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct palabra {
    const char *texto;
    int veces;
};

int por_texto(const void *clave, const void *elemento) {
    return strcmp((const char *) clave, ((const struct palabra *) elemento)->texto);
}

int main(void) {
    struct palabra lista[] = {{"cielo", 1}, {"el", 3}, {"mar", 1}, {"sol", 1}, {"y", 2}};
    struct palabra *p = bsearch("mar", lista, 5, sizeof(struct palabra), por_texto);
    if (p != NULL)
        printf("%s %d, en la posición %td\n", p->texto, p->veces, p - lista);
    printf("%s\n", bsearch("luna", lista, 5, sizeof(struct palabra), por_texto) == NULL ? "luna no está" : "luna está");
    return 0;
}
