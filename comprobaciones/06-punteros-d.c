#include <stdio.h>

void pon_a_cero(int *p) {
    p = 0;
}

int main(void) {
    int v = 7;
    pon_a_cero(&v);
    printf("%d\n", v);
    return 0;
}
