#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *v = malloc(3 * sizeof(int));
    if (v == NULL)
        return 1;
    for (int i = 0; i <= 3; i++)
        v[i] = i * 10;
    printf("%d %d %d\n", v[0], v[1], v[2]);
    free(v);
    return 0;
}
