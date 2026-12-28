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

void count(struct entry *table[], const char *word) {
    unsigned long i = hash(word) % BUCKETS;
    for (struct entry *e = table[i]; e != NULL; e = e->next)
        if (strcmp(e->key, word) == 0) {
            e->value++;
            return;
        }
    struct entry *e = malloc(sizeof(struct entry));
    if (e == NULL)
        exit(1);
    e->key = word;
    e->value = 1;
    e->next = table[i];
    table[i] = e;
}

void clear(struct entry *table[]) {
    for (int i = 0; i < BUCKETS; i++)
        while (table[i] != NULL) {
            struct entry *next = table[i]->next;
            free(table[i]);
            table[i] = next;
        }
}

int longest(struct entry *table[]) {
    int maximum = 0;
    for (int i = 0; i < BUCKETS; i++) {
        int len = 0;
        for (struct entry *e = table[i]; e != NULL; e = e->next)
            len++;
        if (len > maximum)
            maximum = len;
    }
    return maximum;
}

int main(void) {
    const char *text[] = {"the", "sun", "and", "the", "sea", "and", "the", "sky"};
    struct entry *table[BUCKETS] = {NULL};
    for (int i = 0; i < 8; i++)
        count(table, text[i]);
    printf("%d\n", longest(table));
    clear(table);
    const char *anagramas[] = {"stop", "spot", "post", "tops"};
    for (int i = 0; i < 4; i++)
        count(table, anagramas[i]);
    printf("%d\n", longest(table));
    clear(table);
    return 0;
}
