#include <stdio.h>

void cambia(int a) {
    a = 10;
}

int main(void) {
    int a = 1;
    cambia(a);
    printf("%d\n", a);
    return 0;
}
