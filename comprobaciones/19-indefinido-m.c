#include <stdio.h>

void guarda(void) {
    int secreto = 42;
    printf("guarda %d\n", secreto);
}

void lee(void) {
    int x;
    printf("lee %d\n", x);
}

int main(void) {
    guarda();
    lee();
    return 0;
}
