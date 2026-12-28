#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define BUCKETS 7

unsigned long hash(const char *s) {
    unsigned long h = 5381;
    while (*s != '\0') {
        h = h * 33 + (unsigned char) *s;
        s++;
    }
    return h;
}

unsigned long sum(const char *s) {
    unsigned long h = 0;
    while (*s != '\0') {
        h = h + (unsigned char) *s;
        s++;
    }
    return h;
}

int main(void) {
    const char *keys[] = {"stop", "spot", "post", "tops"};
    for (int i = 0; i < 4; i++)
        printf("%s %lu %lu %lu %lu\n", keys[i], sum(keys[i]), sum(keys[i]) % 8,
               hash(keys[i]) % 8, hash(keys[i]) % 7);
    printf("%d %d\n", 5381 % 8, 33 % 8);
    return 0;
}
