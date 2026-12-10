#include <stdio.h>
#include <stddef.h>
#include <string.h>

#define TAM 64

alignas(max_align_t) static unsigned int monton[TAM / 4];
static size_t cima = 0;

void *mi_malloc(size_t n) {
    n = (n + 15) & ~(size_t) 15;
    void *p = NULL;
    if (n <= TAM - cima) {
        p = (char *) monton + cima;
        cima += n;
    }
    return p;
}

void mi_free(void *p) {
    (void) p;
}

int main(void) {
    int *a = mi_malloc(3 * sizeof(int));
    a[0] = 10;
    a[1] = 20;
    a[2] = 30;
    char *s = mi_malloc(6);
    strcpy(s, "hola");
    double *d = mi_malloc(sizeof(double));
    *d = 2.5;
    mi_free(a);
    int *b = mi_malloc(32);
    printf("%s %.1f, y 32 bytes más: %s\n", s, *d, b == NULL ? "NULL" : "sí");
    printf("cima: %zu\n", cima);
    printf("16 bytes más: %s\n", mi_malloc(16) == NULL ? "NULL" : "sí");
    return 0;
}
