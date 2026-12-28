#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define BUCKETS 7

struct entry {
    const char *key;
    int value;
    struct entry *next;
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
    printf("%lu %lu\n", hash("the"), hash("the") % 7);
    printf("%lu %lu\n", hash("and"), hash("and") % 7);
    printf("%zu\n", sizeof(struct entry));
    return 0;
}
