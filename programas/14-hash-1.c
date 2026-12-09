#include <stdio.h>

unsigned long hash(const char *s) {
    unsigned long h = 5381;
    while (*s != '\0') {
        h = h * 33 + (unsigned char) *s;
        s++;
    }
    return h;
}

int main(void) {
    const char *palabras[] = {"sol", "mar", "luna"};
    for (int i = 0; i < 3; i++) {
        unsigned long h = hash(palabras[i]);
        printf("%s: %lu, cubeta %lu\n", palabras[i], h, h % 7);
    }
    return 0;
}
