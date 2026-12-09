#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *notas = malloc(3 * sizeof(int));
    if (notas == NULL)
        return 1;
    notas[0] = 7;
    notas[1] = 9;
    notas[2] = 6;
    printf("%d %d %d\n", notas[0], notas[1], notas[2]);
    free(notas);
    return 0;
}
