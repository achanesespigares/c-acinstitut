#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct palabra {
    const char *texto;
    int veces;
};

int por_veces(const void *a, const void *b) {
    const struct palabra *p = a;
    const struct palabra *q = b;
    if (p->veces > q->veces)
        return -1;
    if (p->veces < q->veces)
        return 1;
    return strcmp(p->texto, q->texto);
}

int main(void) {
    struct palabra lista[] = {{"cielo", 1}, {"mar", 1}, {"el", 3}, {"sol", 1}, {"y", 2}};
    qsort(lista, 5, sizeof(struct palabra), por_veces);
    for (int i = 0; i < 5; i++)
        printf("%s %d\n", lista[i].texto, lista[i].veces);
    return 0;
}
