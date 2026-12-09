#include <stdio.h>

bool es_par(int n) {
    return n % 2 == 0;
}

int main(void) {
    printf("%d %d\n", es_par(7), es_par(-4));
    return 0;
}
