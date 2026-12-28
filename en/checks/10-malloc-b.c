#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *v = calloc(5, sizeof(int));
    if (v == NULL)
        return 1;
    for (int i = 0; i < 5; i++)
        printf("%d ", v[i]);
    printf("\n");
    free(v);
    return 0;
}
