#include <stdio.h>

int *mala(void) {
    int local = 42;
    return &local;
}

int main(void) {
    printf("%p\n", (void *) mala());
    return 0;
}
