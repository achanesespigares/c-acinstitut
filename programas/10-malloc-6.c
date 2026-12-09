#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *p = malloc(sizeof(int));
    if (p == NULL)
        return 1;
    *p = 42;
    free(p);
    printf("Liberado una vez\n");
    free(p);
    printf("Liberado dos veces\n");
    return 0;
}
