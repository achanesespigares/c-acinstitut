#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>

int main(void) {
    char *a = malloc(16);
    char *b = malloc(16);
    uintptr_t da = (uintptr_t) a, db = (uintptr_t) b;
    free(a);
    free(b);
    uintptr_t crudo;
    memcpy(&crudo, (void *) db, sizeof crudo);
    uintptr_t descifrado = crudo ^ (db >> 12);
    printf("%d %d\n", crudo == da, descifrado == da);
    return 0;
}
