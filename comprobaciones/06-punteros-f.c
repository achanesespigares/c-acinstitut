#include <stdio.h>

int main(void) {
    int* a, b;
    b = 0;
    a = &b;
    printf("%zu %zu %d\n", sizeof(a), sizeof(b), *a);
    return 0;
}
