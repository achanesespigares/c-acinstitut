#include <stdio.h>

int *bad(void) {
    int local = 42;
    return &local;
}

int main(void) {
    printf("%p\n", (void *) bad());
    return 0;
}
