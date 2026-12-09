#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CUBETAS 7

struct entrada {
    const char *clave;
    int valor;
    struct entrada *sig;
};

unsigned long hash(const char *s) {
    unsigned long h = 5381;
    while (*s != '\0') {
        h = h * 33 + (unsigned char) *s;
        s++;
    }
    return h;
}

int main(void) {
    printf("%lu %lu\n", hash("el"), hash("el") % 7);
    printf("%lu %lu\n", hash("y"), hash("y") % 7);
    printf("%zu\n", sizeof(struct entrada));
    return 0;
}
