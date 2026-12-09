#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CUBETAS 7

unsigned long hash(const char *s) {
    unsigned long h = 5381;
    while (*s != '\0') {
        h = h * 33 + (unsigned char) *s;
        s++;
    }
    return h;
}

unsigned long suma(const char *s) {
    unsigned long h = 0;
    while (*s != '\0') {
        h = h + (unsigned char) *s;
        s++;
    }
    return h;
}

int main(void) {
    const char *claves[] = {"roma", "amor", "mora", "ramo"};
    for (int i = 0; i < 4; i++)
        printf("%s %lu %lu %lu %lu\n", claves[i], suma(claves[i]), suma(claves[i]) % 8,
               hash(claves[i]) % 8, hash(claves[i]) % 7);
    printf("%d %d\n", 5381 % 8, 33 % 8);
    return 0;
}
