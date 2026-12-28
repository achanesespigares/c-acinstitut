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
        if (e->key == word) {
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

void write_file(struct entry *table[]) {
    for (int i = 0; i < BUCKETS; i++)
        for (struct entry *e = table[i]; e != NULL; e = e->next)
            printf("%s %d  ", e->key, e->value);
    printf("\n");
}

int main(void) {
    const char *text[] = {"the", "sun", "and", "the", "sea", "and", "the", "sky"};
    struct entry *table[BUCKETS] = {NULL};
    for (int i = 0; i < 8; i++)
        count(table, text[i]);
    write_file(table);
    clear(table);
    char *copies[8];
    for (int i = 0; i < 8; i++) {
        copies[i] = strdup(text[i]);
        count(table, copies[i]);
    }
    write_file(table);
    clear(table);
    for (int i = 0; i < 8; i++)
        free(copies[i]);
    return 0;
}
