#include <stdio.h>

void set_to_zero(int *p) {
    p = 0;
}

int main(void) {
    int v = 7;
    set_to_zero(&v);
    printf("%d\n", v);
    return 0;
}
