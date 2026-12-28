#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>

int main(void) {
    char *a = malloc(16), *b = malloc(16), *c = malloc(16);
    uintptr_t da = (uintptr_t) a, db = (uintptr_t) b;
    free(a);
    free(b);
    free(c);
    char *x = malloc(16), *y = malloc(16), *z = malloc(16);
    char *others[] = {x, y, z};
    for (int i = 0; i < 3; i++) {
        uintptr_t d = (uintptr_t) others[i];
        printf("%c ", d == da ? 'a' : d == db ? 'b' : 'c');
    }
    printf("\n");
    free(x);
    free(y);
    free(z);
    return 0;
}
