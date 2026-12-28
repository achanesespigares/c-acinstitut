#include <stdio.h>

void increment(int *n) {
    (*n)++;
}

int main(void) {
    int v = 41;
    increment(&v);
    printf("%d\n", v);
    return 0;
}
