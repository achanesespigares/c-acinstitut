#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *a = malloc(16);
    int *b = malloc(16);
    for (int i = 0; i <= 7; i++)
        a[i] = 0;
    free(b);
    free(a);
    printf("fin\n");
    return 0;
}
