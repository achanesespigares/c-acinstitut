#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int alfabetico(const void *a, const void *b) {
    return strcmp(*(const char *const *) a, *(const char *const *) b);
}

int main(void) {
    const char *palabras[] = {"sol", "mar", "el", "cielo", "y"};
    qsort(palabras, 5, sizeof(palabras[0]), alfabetico);
    for (int i = 0; i < 5; i++)
        printf("%s ", palabras[i]);
    printf("\n");
    return 0;
}
