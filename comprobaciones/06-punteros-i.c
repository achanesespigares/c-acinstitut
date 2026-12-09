#include <stdio.h>

int main(void) {
    int x = 3;
    int y = 8;
    printf("%zu %zu\n", sizeof(int *), sizeof(double **));
    printf("%d %d\n", x, y);
    return 0;
}
