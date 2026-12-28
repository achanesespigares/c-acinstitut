---
title: "Project: counting the words of a book"
subtitle: The whole of Don Quixote, word by word
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

The five parts of the book have taught C piece by piece: memory, data structures, what happens internally, and the tools for debugging, watching, testing and measuring. Each chapter used small programs, made to teach a single idea.

This chapter is the first project: a real program, which brings together nearly all of the above. It reads a whole book, *Don Quixote*, in the original Spanish, and says which words Cervantes uses most.

## The question

Which words appear most often in *Don Quixote*, and how many times? To find out you have to read a file of more than 2 MB, split it into words, count each one, sort them and free all the memory at the end. How do you do each step in C? And how do you know that the result is right?

## The idea

The program does five things, one after another:

1. **Read** the whole file into a block on the heap (chapters 10 and 16).
2. **Split** the text into words, letter by letter.
3. **Count** each word in a hash table that grows when it fills up (chapter 14).
4. **Sort** the words from most to least frequent with `qsort` (chapter 15), and print the first ten.
5. **Free** everything it has allocated.

Before writing a line you have to decide what a word is. Here, a word is a run of consecutive letters, and anything else cuts it: a space, a comma, a hyphen or a number. The letters are the ones from `a` to `z` and the Spanish ones: `á`, `é`, `í`, `ó`, `ú`, `ü`, `ñ`, and the other accented letters that appear in the text. Also, `Él` and `él` (“he”) count as the same word: the program turns all the letters into lowercase.

The same project, with the same rules and the same book, is in the Rust, Haskell and Go books of this collection. They all have to print exactly the same numbers.

The text is `textos/quijote.txt`, which is in [this book's repository](https://github.com/achanesespigares/c-acinstitut/blob/main/textos/quijote.txt): *El ingenioso hidalgo don Quijote de la Mancha*, by Miguel de Cervantes (1605 and 1615), which is in the public domain. The transcription is by Joaquín Cuenca Abela and an anonymous volunteer, and it is taken from [Project Gutenberg](https://www.gutenberg.org/ebooks/2000), without the Project Gutenberg license and notices at the beginning and at the end. It is 2,168,288 bytes. To run the programs in this chapter, download it and put it in the same folder as the program.

:::{note} Why in Spanish
We count the words of the original, and not of a translation, for two reasons: it is the same file for all the books in the collection, so the results can be compared, and its accented letters take up two bytes each, which is just what section 2 needs. You don't have to know Spanish: whenever a word matters, its meaning is next to it.
:::

## Building it

The first three sections build the parts with short pieces of text, and the usual viewer shows the memory step by step. The fourth puts them together and reads the whole book, watched by ASan and Valgrind (chapter 23). The fifth tests the pieces (chapter 24), and the sixth, In depth, measures the table with Cachegrind (chapter 25).

### 1 · Reading a whole file

:::{tip} Predict
`read_all` starts with a block of 16 bytes and doubles it each time it fills up. The file is 61 bytes. How many times will it call `realloc`? How many bytes will the block have at the end?
:::

```c
#include <stdio.h>
#include <stdlib.h>

#define CAP 16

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

int main(void) {
    size_t size;
    char *text = read_all("mancha.txt", &size);
    if (text == NULL)
        return 1;
    printf("%zu bytes: %.*s", size, (int) size, text);
    free(text);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/26-palabras-1.json","config":{"etiqueta":"realloc","idea":"fread fills the block; when no more fits, realloc doubles it: 16, 32 and 64 bytes. At the end 3 are left over, and the text has no \\0: that is why you need size.","titulo":"Reading without knowing how much"}}
```

You don't know beforehand how much space the file takes up. `read_all` starts with a small block, and `fread` fills it as much as it can. If it fills it completely, there may be more of the file left: `realloc` doubles the block (chapter 10), and the loop keeps reading from where it left off, at `t + n`. When `fread` returns 0, the file has ended.

The file `mancha.txt` holds the famous beginning of the book, “En un lugar de la Mancha, de cuyo nombre no quiero acordarme”: “In a village of La Mancha, the name of which I have no desire to call to mind”, in John Ormsby's translation. Here the block goes from 16 to 32 bytes, and from 32 to 64: two `realloc` calls, and 3 bytes are left over. The first time, the block doesn't fit where it is, and `realloc` moves it somewhere else; the second time, it fits, and it stays. In the program for the whole book, `CAP` is 4096: for the 2,168,288 bytes of *Don Quixote*, the block doubles ten times, up to 4 MiB. Doubling, instead of adding a fixed piece each time, keeps the copies made by `realloc` few even if the file is big.

The text doesn't end in `'\0'`: it isn't a string, it is bytes. That is why `read_all` also returns how many it has read, in `*size`, and `printf` prints exactly those with `%.*s`.

### 2 · What a letter is in UTF-8

:::{tip} Predict
The text is `"¡Él, SEÑOR!"` (“Him, SIR!”). How many words will you get, and what will they look like?
:::

```c
#include <stdio.h>
#include <string.h>

#define MAX_WORD 64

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

int main(void) {
    const char *s = "¡Él, SEÑOR!";
    char word[MAX_WORD];
    size_t i = 0;
    while (next_word((const unsigned char *) s, strlen(s), &i, word) > 0)
        printf("%s\n", word);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/26-palabras-2.json","config":{"etiqueta":"UTF-8","idea":"“É” and “Ñ” take up two bytes each, and both start with 0xC3. To make them lowercase, 0x20 is added to the second byte, just as 32 is added to a letter from A to Z.","titulo":"Two bytes per letter"}}
```

The text is in **UTF-8**, the most widely used way of storing text. Each letter from `a` to `z` takes up one byte, the same one as in ASCII. The others take up two to four bytes: the first one says how many there are, and the following ones always start with the bits `10`. The Spanish letters with an accent or a dieresis, and the `ñ`, all have two bytes, and the first one is `0xC3`: `É` is `0xC3 0x89`, and `Ñ` is `0xC3 0x91`.

That is what `letter` looks at. If the byte is a letter from `a` to `z` or from `A` to `Z`, the letter takes up 1 byte. If it is `0xC3` followed by a byte from `0x80` to `0xBF`, it takes up 2, except for two cases that aren't letters: `×` (`0xC3 0x97`) and `÷` (`0xC3 0xB7`). Everything else, 0: `¡` is two bytes that start with `0xC2`, and the dash `—`, three that start with `0xE2`.

Turning letters into lowercase is adding too. For a letter from `A` to `Z`, `'a' - 'A'`, 32. For a two-byte one, a capital has its second byte between `0x80` and `0x9E`, and its lowercase letter is 0x20 further on: `É`, `0xC3 0x89`, becomes `é`, `0xC3 0xA9`.

The words in this text are `él` and `señor`. These rules work for *Don Quixote*, which only has letters like these: they are no good for Greek or Russian, for example (section 7).

### 3 · A hash table that grows

:::{tip} Predict
The table starts with 1 bucket, and it doubles when it has more words than buckets. With 5 different words, how many buckets will it have at the end?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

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

int main(void) {
    const char *text[] = {"the", "sun", "and", "the", "sea", "and", "the", "sky"};
    struct table t = {calloc(1, sizeof(struct entry *)), 1, 0};
    if (t.buckets == NULL)
        return 1;
    for (int i = 0; i < 8; i++)
        count(&t, text[i]);
    printf("%zu buckets, %zu words\n", t.nbuckets, t.n);
    for (size_t i = 0; i < t.nbuckets; i++)
        for (struct entry *e = t.buckets[i]; e != NULL; e = e->next)
            printf("bucket %zu: %s %ld\n", i, e->key, e->value);
    clear(&t);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/26-palabras-3.json","config":{"etiqueta":"growing","idea":"Each time there are more words than buckets, grow allocates twice as many and moves each entry to its new bucket, with the same hash. The entries aren't copied: only their pointers change.","titulo":"From 1 to 8 buckets"}}
```

The table is the one from chapter 14, with the same `hash` function, but now its size isn't fixed. `struct table` stores the array of buckets, how many there are and how many words it holds. When there are more words than buckets, `count` calls `grow`, which allocates twice as many buckets and moves each entry to them. The hash of a word doesn't change, but the remainder of dividing it by the number of buckets does: each entry may land in another bucket.

Here the table goes from 1 to 2 buckets, from 2 to 4 and from 4 to 8. That way there is always, on average, at most one word per bucket, and looking up a word costs more or less the same with 5 words as with 20,000.

There is another difference from chapter 14. There, the key pointed to the word in the program. Here, each word is read into the same array, `word`, which is overwritten by the next one: the table needs its own copy. `strdup` allocates a block and copies the string into it, and that block has to be freed later, in `clear`. `strdup` has been in the standard library since C23.

### 4 · The whole book, without leaks

:::{tip} Predict
Which do you think is the most frequent word in *Don Quixote*? Will ASan or Valgrind find anything?
:::

```c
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
    free(all);
    clear(&t);
    free(text);
    return 0;
}
```

```{anywidget} ../widgets/vigilancia.mjs
{"archivo":"datos/vigilancia/26-palabras-4.json","config":{"etiqueta":"the book","idea":"383,633 words, 22,943 different ones, and the most frequent is “que” (“that”). ASan finds nothing, and Valgrind counts as many frees as allocations.","titulo":"The whole of Don Quixote","ejecuciones":["sin","asan","valgrind"],"notas":{"sin":"The first ten are short words, the kind that join the others: “que” (that), “de” (of), “y” (and), “la” (the)… “don” is number 17, with 2714 times.","valgrind":"More than 45,000 allocations: nearly all of them, two for each different word, the entry and its copy with <code>strdup</code>. They all have their <code>free</code>."}}}
```

`main` puts the pieces together. It reads the book, gets the words one by one with `next_word` and counts them. Then it copies the pointers to the 22,943 entries of the table to an array, `all`, and sorts it with `qsort`. `compare` puts the most frequent word first and, if two appear the same number of times, the one that goes first according to `strcmp`. That way the order doesn't depend on what the table is like on the inside, and the other languages can give exactly the same result.

The winner is `que` (“that”, “which”), which appears 20,769 times, followed by `de` (“of”) and `y` (“and”). They are the words that join the others, and in any book in Spanish they come first. To find the people in the story you have to look further down (exercise 2).

ASan finds nothing, and Valgrind says that all the blocks have been freed: no leaks are possible. Each `malloc`, `calloc`, `realloc` and `strdup` has its `free`, in `grow`, in `clear` or at the end of `main`.

### 5 · Testing the pieces

:::{tip} Predict
How many words are there in `"well-made"`? And in `"year 1605"`?
:::

```c
#include <stdio.h>
#include <string.h>

#define MAX_WORD 64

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

size_t how_many(const char *s) {
    char word[MAX_WORD];
    size_t i = 0, n = 0;
    while (next_word((const unsigned char *) s, strlen(s), &i, word) > 0)
        n++;
    return n;
}

const char *first_word(const char *s) {
    static char word[MAX_WORD];
    size_t i = 0;
    next_word((const unsigned char *) s, strlen(s), &i, word);
    return word;
}

static int failures = 0;

static void check(int ok, const char *what) {
    printf("%s %s\n", ok ? "ok    " : "FAIL  ", what);
    if (!ok)
        failures++;
}

#define CHECK(e) check((e), #e)

int main(void) {
    CHECK(how_many("En un lugar de la Mancha") == 6);
    CHECK(how_many("") == 0);
    CHECK(how_many("¿¡—!?") == 0);
    CHECK(strcmp(first_word("¡ÉL!"), "él") == 0);
    CHECK(strcmp(first_word("SEÑOR"), "señor") == 0);
    CHECK(strcmp(first_word("PINGÜINO"), "pingüino") == 0);
    CHECK(how_many("well-made") == 2);
    CHECK(how_many("year 1605") == 1);
    CHECK(how_many("3×4") == 0);
    printf("%d failed\n", failures);
    return failures != 0;
}
```

```{anywidget} ../widgets/pruebas.mjs
{"archivo":"datos/pruebas/26-palabras-5.json","config":{"etiqueta":"tests","idea":"Nine tests with the odd cases: the empty text, only punctuation, capitals with an accent, the dieresis, a hyphen, a number and the × sign. They all pass, with the sanitizers too.","titulo":"The cases at the edges","ejecuciones":[{"nombre":"Tests"},{"nombre":"With sanitizers","opciones":["-fsanitize=address,undefined"]}]}}
```

Counting 383,633 words doesn't tell you whether they are counted properly. The tests from chapter 24 do, one rule at a time: a text without letters has no words, `ÉL` becomes `él`, `PINGÜINO` (“penguin”) keeps its dieresis, the hyphen splits `well-made` in two, and `1605` isn't a word. The version for the whole book is also checked against another one written in Python, which gives exactly the same (the three-language box).

gcov says that the only lines that haven't run are the ones used when a test fails. But a line that has run isn't a case that has been tested: there is no test, for example, for a word that is too long for `word` (exercise 6).

::::{div}
:class: afondo
### 6 · The size of the table

:::{tip} Predict
What if the table didn't grow, and always had 1024 buckets? With 22,943 different words, how many words would there be in each bucket, on average?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

#define CAP 4096
#define MAX_WORD 64
#ifndef INITIAL
#define INITIAL 1
#endif
#ifndef GROWS
#define GROWS 1
#endif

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

double now(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    size_t size;
    char *text = read_all("quijote.txt", &size);
    if (text == NULL) {
        printf("Can't read quijote.txt\n");
        return 1;
    }
    double t0 = now();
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
    double t1 = now();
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
    printf("~ count: %.1f ms\n", (t1 - t0) * 1e3);
    free(all);
    clear(&t);
    free(text);
    return 0;
}
```

```{anywidget} ../widgets/rendimiento.mjs
{"archivo":"datos/rendimiento/26-palabras-6.json","config":{"etiqueta":"table","idea":"With 1024 fixed buckets, each bucket has about 22 words, and each search goes through many of them: strcmp runs ten times as many instructions and misses nearly twenty times as often in the cache.","titulo":"To grow or not to grow","lineas":[83,112],"ejecuciones":[{"nombre":"The table grows"},{"nombre":"Fixed, 1024 buckets","opciones":["-DGROWS=0","-DINITIAL=1024"]}],"notas":{"1":"The table ends up with 32,768 buckets, and most of them have one word or none. Line 83, the one with the hash, takes more instructions than the search.","2":"With 1024 buckets, each search goes through a list of about 22 entries, each one in a different place on the heap: it is the linked list from chapter 25."}}}
```

With `-DGROWS=0 -DINITIAL=1024`, the table starts with 1024 buckets and never grows. There are about 22 words in each bucket, and each search works its way along its list, comparing with `strcmp`. Line 112, the one with `strcmp`, goes from about 4 million instructions to more than 41 million, and from about 229,000 cache misses to more than 4 million: each entry of the list is in a different place on the heap, as in section 4 of chapter 25. Counting takes quite a bit longer.

Growing has a cost too: each time, `grow` recalculates the hash of every word in the table. That is why line 83 runs more instructions in the table that grows. But since the size doubles, it only grows 15 times, and in total it costs much less than searching in long lists.

### 7 · Beyond this book

The rules in `letter` work for *Don Quixote* and for nearly any text in Spanish, but not for all texts. In UTF-8, Greek or Cyrillic letters also have two bytes, but their first byte isn't `0xC3`; those of other alphabets take up three or four. And turning letters into lowercase isn't always adding: the German `ß`, in capitals, is two letters, and in Turkish both the lowercase `i` and the capital `İ` have a dot. For that there are libraries such as ICU, which know the rules of each language.

Reading the whole file into memory works well with 2 MB. With a file of many gigabytes, it would be better to read it in pieces, taking care not to split a word in the middle, or to ask the system to place it in memory without copying it (`mmap`).

`wc -w`, in the terminal, also counts words, and gives a similar number but not the same one: for `wc`, a word is whatever is between spaces, no matter what it is (exercise 4). Counting words seems easy until you have to say what a word is.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Reading the file | `read_all`, with `fread` and `realloc` | `open(…).read()` | `fs::read_to_string(…)` |
| Splitting into words | `letter`, looking at the UTF-8 bytes | `c.isalpha()` and `c.lower()`, letter by letter | `split(\|c\| !c.is_alphabetic())` and `to_lowercase()` |
| Counting | The hash table, by hand | `collections.Counter` | `HashMap` and `*count.entry(p).or_insert(0) += 1` |
| Sorting | `qsort` with `compare` | `most_common(10)` | `sort_by`, because a `HashMap` has no order |
| Freeing | `clear` and `free` | The garbage collector | When the block ends, by itself |

Checked with Python 3.13 and Rust 1.97: with *Don Quixote*, both print exactly the same as the C program. In `most_common`, the words that appear the same number of times go in the order in which they first appeared; there are no ties among the first ten, and that is why it matches.
:::

## Connections

- Chapters 10, 14, 15 and 16 provided the pieces: `realloc`, the hash table, `qsort` and files.
- Chapters 23, 24 and 25 provided the tools: the sanitizers and Valgrind, the tests, and Cachegrind for measuring.
- The books on [Rust](https://rust.antonychanes.com/capitulos/palabras), [Haskell](https://haskell.antonychanes.com) and [Go](https://go.antonychanes.com) (in Spanish) do the same project, with the same book and the same results.

## What is still missing

The program calls `malloc` and its companions more than 45,000 times, and it has never wondered what they do. Chapter 20 took a look inside: the headers, the chunks, the tcache. But how does `malloc` decide which address to return? What does `free` do with the block it is given? And why does `realloc` sometimes move the block and sometimes not? The best way to find out is to write one. It is the last project, chapter 27: *Writing your own `malloc`*.

## Exercises

1. **The first twenty.** Change the 10 in `main` to a 20. Which words are numbers 11 to 20?

2. **The people in the story.** Write a function `long times(struct table *t, const char *word)` that looks up a word in the table and says how many times it appears, or 0. How many times do `quijote`, `sancho`, `dulcinea` and `rocinante` (Don Quixote's horse) appear?

3. **Only once.** How many different words appear only once in the whole book?

4. **What `wc` counts.** Run `wc -w quijote.txt`. How many words does it say? Why doesn't it have to match?

5. **How many times it grows.** Count the calls to `grow` with a global variable. How many are there, and how many buckets does the table have at the end? And if it starts with `-DINITIAL=1024`?

6. **A word that is too long.** Add to section 5 a test with a word of 70 letters `a`. How many words does `how_many` count? How many bytes does the one returned by `first_word` have?

::::{div}
:class: afondo
7. **A text that ends halfway.** In `letter`, remove `i + 1 < size`, and have the program read a file with the bytes `End` and `0xC3`, half of a letter (`printf 'End\303' > short.txt`). What does the program print? And compiled with ASan? What does Valgrind say?

8. **In Rust.** Write the Rust version from the box: it reads the book, counts with a `HashMap`, sorts with `sort_by` and prints the same as the C program. Compare the two outputs with `diff`.
::::

## Answers

1. `con` (“with”, 4275), `por` (“by”, 3945), `lo` (“it”, 3492), `las` (“the”, 3486), `le` (“him”, “her”, 3420), `su` (“his”, “her”, 3388), `don` (2714), `del` (“of the”, 2536), `me` (“me”, 2345) and `como` (“as”, 2270).
2. `quijote`, 2241 times; `sancho`, 2174; `dulcinea`, 286; `rocinante`, 207.

   ```c
   long times(struct table *t, const char *word) {
       for (struct entry *e = t->buckets[hash(word) % t->nbuckets]; e != NULL; e = e->next)
           if (strcmp(e->key, word) == 0)
               return e->value;
       return 0;
   }
   ```
3. 11,151, nearly half of the 22,943 different ones. It happens in nearly any long text: many words appear only once.
4. In a UTF-8 terminal, as nearly all are today, `wc` says 386,614, about 3,000 more than our 383,633. For `wc`, a word is everything between spaces, so it also counts the numbers and nearly 3,000 dashes that stand alone. A dash with no space, as in `—dijo` (“he said”, with the dash that opens a line of dialogue), doesn't add anything. And `contento,que`, with no space after the comma, is one word for it and two for our program. With `LC_ALL=C wc -w quijote.txt` it doesn't count the loose dashes, and says 383,630: very close to ours, but by chance.
5. 15 times, from 1 to 32,768 buckets. Starting with 1024, it grows 5 times, up to the same 32,768.
6. It counts one word, and `first_word` returns 63 letters `a`: `next_word` stores at most `MAX_WORD - 1` bytes and the `'\0'`, and skips the rest of the word. Both tests pass. The longest word in *Don Quixote*, `bienintencionadamente` (“with good intentions”), has 21 bytes.

::::{div}
:class: afondo
7. With no tools it prints `end`, as if nothing were wrong: `letter` reads the byte after the text, which is inside the block of `read_all` but nobody has written to it, and here it didn't look like part of a letter. With ASan it prints `endþ`: ASan fills each new block with the byte `0xBE`, and `0xC3 0xBE` is a `þ`. ASan gives no warning, because the byte is inside the allocated block. Valgrind does: `Conditional jump or move depends on uninitialised value(s)` in `letter`, twice. A mistake like this can give a different result on each computer.
8. `diff` prints nothing: the two outputs are identical.

   ```rust
   use std::collections::HashMap;
   use std::fs;

   fn main() {
       let text = fs::read_to_string("quijote.txt").unwrap();
       let mut count: HashMap<String, u64> = HashMap::new();
       let mut total = 0;
       for p in text.split(|c: char| !c.is_alphabetic()).filter(|p| !p.is_empty()) {
           *count.entry(p.to_lowercase()).or_insert(0) += 1;
           total += 1;
       }
       let mut all: Vec<_> = count.iter().collect();
       all.sort_by(|a, b| b.1.cmp(a.1).then(a.0.cmp(b.0)));
       println!("{} words, {} different", total, count.len());
       for (p, n) in all.iter().take(10) {
           println!("{:7} {}", n, p);
       }
   }
   ```
::::
