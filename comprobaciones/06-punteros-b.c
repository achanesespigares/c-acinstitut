#include <stdio.h>

void incrementa(int *n) {
    (*n)++;
}

int main(void) {
    int v = 41;
    incrementa(&v);
    printf("%d\n", v);
    return 0;
}
