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
    uintptr_t raw;
    memcpy(&raw, (void *) db, sizeof raw);
    uintptr_t decoded = raw ^ (db >> 12);
    printf("%d %d\n", raw == da, decoded == da);
    return 0;
}
