#include <stdio.h>

int n = 5;

void cambia(void) {
    int n = 1;
    n = n + 1;
}

void cambia_de_verdad(void) {
    n = 1;
    n = n + 1;
}

int main(void) {
    cambia();
    printf("%d\n", n);
    cambia_de_verdad();
    printf("%d\n", n);
    return 0;
}
