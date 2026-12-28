#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define CAP 4096
#define MAX_WORD 64
#define INITIAL 1
#define GROWS 1

struct entry {
    char *key;
    long value;
    struct entry *next;
};

struct table {
    struct entry **buckets;
    size_t nbuckets;
    size_t n;
};

char *read_all(const char *name, size_t *size) {
    FILE *f = fopen(name, "rb");
    if (f == NULL)
        return NULL;
    size_t cap = CAP, n = 0, got;
    char *t = malloc(cap);
    while (t != NULL && (got = fread(t + n, 1, cap - n, f)) > 0) {
        n += got;
        if (n == cap) {
            cap *= 2;
            char *bigger = realloc(t, cap);
            if (bigger == NULL)
                free(t);
            t = bigger;
        }
    }
    fclose(f);
    *size = n;
    return t;
}

int letter(const unsigned char *s, size_t i, size_t size) {
    if ((s[i] >= 'a' && s[i] <= 'z') || (s[i] >= 'A' && s[i] <= 'Z'))
        return 1;
    if (s[i] == 0xC3 && i + 1 < size && s[i + 1] >= 0x80 && s[i + 1] <= 0xBF &&
        s[i + 1] != 0x97 && s[i + 1] != 0xB7)
        return 2;
    return 0;
}

size_t next_word(const unsigned char *s, size_t size, size_t *i, char *word) {
    while (*i < size && letter(s, *i, size) == 0)
        (*i)++;
    size_t n = 0;
    int k;
    while (*i < size && (k = letter(s, *i, size)) > 0) {
        if (n + k < MAX_WORD) {
            word[n] = s[*i];
            if (k == 1 && s[*i] <= 'Z')
                word[n] += 'a' - 'A';
            if (k == 2) {
                word[n + 1] = s[*i + 1];
                if (s[*i + 1] <= 0x9E)
                    word[n + 1] += 0x20;
            }
            n += k;
        }
        *i += k;
    }
    word[n] = '\0';
    return n;
}

unsigned long hash(const char *s) {
    unsigned long h = 5381;
    while (*s != '\0') {
        h = h * 33 + (unsigned char) *s;
        s++;
    }
    return h;
}

void grow(struct table *t) {
    size_t new_size = 2 * t->nbuckets;
    struct entry **c = calloc(new_size, sizeof(struct entry *));
    if (c == NULL)
        exit(1);
    for (size_t i = 0; i < t->nbuckets; i++) {
        struct entry *e = t->buckets[i];
        while (e != NULL) {
            struct entry *next = e->next;
            size_t j = hash(e->key) % new_size;
            e->next = c[j];
            c[j] = e;
            e = next;
        }
    }
    free(t->buckets);
    t->buckets = c;
    t->nbuckets = new_size;
}

void count(struct table *t, const char *word) {
    size_t i = hash(word) % t->nbuckets;
    for (struct entry *e = t->buckets[i]; e != NULL; e = e->next)
        if (strcmp(e->key, word) == 0) {
            e->value++;
            return;
        }
    struct entry *e = malloc(sizeof(struct entry));
    if (e == NULL || (e->key = strdup(word)) == NULL)
        exit(1);
    e->value = 1;
    e->next = t->buckets[i];
    t->buckets[i] = e;
    t->n++;
    if (GROWS && t->n > t->nbuckets)
        grow(t);
}

void clear(struct table *t) {
    for (size_t i = 0; i < t->nbuckets; i++)
        while (t->buckets[i] != NULL) {
            struct entry *next = t->buckets[i]->next;
            free(t->buckets[i]->key);
            free(t->buckets[i]);
            t->buckets[i] = next;
        }
    free(t->buckets);
}

int compare(const void *a, const void *b) {
    const struct entry *x = *(struct entry *const *) a;
    const struct entry *y = *(struct entry *const *) b;
    if (x->value != y->value)
        return x->value < y->value ? 1 : -1;
    return strcmp(x->key, y->key);
}

long times(struct table *t, const char *word) {
    for (struct entry *e = t->buckets[hash(word) % t->nbuckets]; e != NULL; e = e->next)
        if (strcmp(e->key, word) == 0)
            return e->value;
    return 0;
}

int main(void) {
    size_t size;
    char *text = read_all("quijote.txt", &size);
    if (text == NULL) {
        printf("Can't read quijote.txt\n");
        return 1;
    }
    struct table t = {calloc(INITIAL, sizeof(struct entry *)), INITIAL, 0};
    if (t.buckets == NULL)
        return 1;
    char word[MAX_WORD];
    size_t i = 0;
    long total = 0;
    while (next_word((const unsigned char *) text, size, &i, word) > 0) {
        count(&t, word);
        total++;
    }
    struct entry **all = malloc(t.n * sizeof(struct entry *));
    if (all == NULL)
        return 1;
    size_t k = 0;
    for (size_t c = 0; c < t.nbuckets; c++)
        for (struct entry *e = t.buckets[c]; e != NULL; e = e->next)
            all[k++] = e;
    qsort(all, t.n, sizeof(struct entry *), compare);
    printf("%ld words, %zu different\n", total, t.n);
    for (size_t j = 0; j < 10 && j < t.n; j++)
        printf("%7ld %s\n", all[j]->value, all[j]->key);
    const char *nombres[] = {"quijote", "sancho", "dulcinea", "rocinante"};
    for (int j = 0; j < 4; j++)
        printf("%s: %ld\n", nombres[j], times(&t, nombres[j]));
    free(all);
    clear(&t);
    free(text);
    return 0;
}
