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
    e->key = strdup(word);
    if (e->key == NULL)
        exit(1);
    e->value = 1;
    e->next = table[i];
    table[i] = e;
}

void clear(struct entry *table[]) {
    for (int i = 0; i < BUCKETS; i++)
        while (table[i] != NULL) {
            struct entry *next = table[i]->next;
            free((char *) table[i]->key);
            free(table[i]);
            table[i] = next;
        }
}

int main(void) {
    const char *phrase = "the sun and the sea and the sky";
    struct entry *table[BUCKETS] = {NULL};
    char word[16];
    int used;
    while (sscanf(phrase, "%15s%n", word, &used) == 1) {
        count(table, word);
        phrase += used;
    }
    for (int i = 0; i < BUCKETS; i++)
        for (struct entry *e = table[i]; e != NULL; e = e->next)
            printf("%s %d\n", e->key, e->value);
    clear(table);
    return 0;
}
