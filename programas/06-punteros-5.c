#include <stdio.h>

int main(void) {
    int x = 5;
    int *px = &x;
    int **ppx = &px;
    **ppx = 7;
    printf("%d %zu %zu\n", x, sizeof(px), sizeof(ppx));
    return 0;
}
