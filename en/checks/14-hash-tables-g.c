#include <stdio.h>
#include <string.h>

#define BUCKETS 7

static const char DELETED[] = "";

unsigned long hash(const char *s) {
    unsigned long h = 5381;
    while (*s != '\0') {
        h = h * 33 + (unsigned char) *s;
        s++;
    }
    return h;
}

void insert(const char *table[], const char *key) {
    unsigned long i = hash(key) % BUCKETS;
    while (table[i] != NULL && table[i] != DELETED)
        i = (i + 1) % BUCKETS;
    table[i] = key;
}

int contains(const char *table[], const char *key) {
    unsigned long i = hash(key) % BUCKETS;
    while (table[i] != NULL) {
        if (table[i] != DELETED && strcmp(table[i], key) == 0)
            return 1;
        i = (i + 1) % BUCKETS;
    }
    return 0;
}

void erase(const char *table[], const char *key) {
    unsigned long i = hash(key) % BUCKETS;
    while (table[i] != NULL) {
        if (table[i] != DELETED && strcmp(table[i], key) == 0) {
            table[i] = DELETED;
            return;
        }
        i = (i + 1) % BUCKETS;
    }
}

int main(void) {
    const char *table[BUCKETS] = {NULL};
    insert(table, "sky");
    insert(table, "fire");
    insert(table, "star");
    erase(table, "fire");
    printf("star: %d, fire: %d\n", contains(table, "star"), contains(table, "fire"));
    insert(table, "boat");
    printf("boat: %d, in slot 6: %s\n", contains(table, "boat"), table[6]);
    return 0;
}
