---
title: Hash tables
subtitle: Going straight to the spot
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

At the coat check in a theater you don't look for your coat hanger by hanger. When you leave it they give you a tag with a number, and with that number the person at the counter goes straight to the right hook.

The number says nothing about the coat. It only says where it is.

## The question

A balanced tree finds a value among a million in about 20 steps, and a list needs up to a million. Can you do what they do at the coat check: work out the spot from the value itself and look only there?

## The idea

A **hash table** is an array of **buckets**. To know which bucket a key goes in, a **hash function** turns it into a number, and the remainder of dividing that number by the number of buckets gives the bucket: with 7 buckets, a number between 0 and 6.

```c
unsigned long i = hash(key) % 7;
```

The same key always gives the same number, so to look for it you work out its bucket again and look only there.

There are more possible keys than buckets, so sometimes two keys land in the same one: that is a **collision**. You can't avoid them, only spread the keys well. The simplest way to store the ones that collide is for each bucket to be a linked list, like the ones in chapter 11: that is **chaining**.

## Building it

### 1 · A hash function

The hash function in this chapter is **djb2**, which Daniel J. Bernstein posted years ago in the newsgroup `comp.lang.c`. It starts at 5381 and, for each letter, multiplies by 33 and adds the letter's code.

:::{tip} Predict
What number do you get for “sun”, if `s` is 115, `u` is 117 and `n` is 110? Which bucket does it land in, out of 7?
:::

```c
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
    const char *words[] = {"sun", "sea", "star"};
    for (int i = 0; i < 3; i++) {
        unsigned long h = hash(words[i]);
        printf("%s: %lu, bucket %lu\n", words[i], h, h % 7);
    }
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/14-hash-1.json","config":{"etiqueta":"djb2","idea":"A hash function turns the key into a number. With the remainder of dividing it by the number of buckets, that number says which bucket the key goes in.","titulo":"From a word to a number"}}
```

For “sun”, `h` starts at 5381. The `s`: 5381 · 33 + 115 = 177,688. The `u`: 177,688 · 33 + 117 = 5,863,821. The `n`: 5,863,821 · 33 + 110 = 193,506,203. The remainder when you divide by 7 is 2, and line 16 prints `sun: 193506203, bucket 2`. “sea” goes to bucket 0 and “star” goes to bucket 6.

Each letter multiplies everything before it by 33, so the order they come in matters: “star” and “rats” give different numbers. Why 33 works better than other numbers has never been fully explained: it is a choice that gives good results in practice.

`h` is an `unsigned long`, 8 bytes and with no sign. With long words the number doesn't fit, but in an unsigned type C makes it wrap around, like an odometer, and the result is still the same every time. And the conversion to `unsigned char` on line 6 is there because of accented letters: in UTF-8 they are bytes of 128 or more, which in a signed `char` would be negative (chapter 8).

### 2 · Buckets with lists

The table is an array of 7 pointers, one per bucket, and each one points to the first entry in its list. Each **entry** stores the key, its value and the arrow to the next one.

:::{tip} Predict
“sun”, “sea”, “star” and “moon” are inserted, in that order. “moon” lands in bucket 2, the one for “sun”. How many keys does `find` look at to find “sun”? And for “storm”?
:::

```c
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

void insert(struct entry *table[], const char *key, int value) {
    unsigned long i = hash(key) % BUCKETS;
    struct entry *e = malloc(sizeof(struct entry));
    if (e == NULL)
        exit(1);
    e->key = key;
    e->value = value;
    e->next = table[i];
    table[i] = e;
}

struct entry *find(struct entry *table[], const char *key) {
    struct entry *e = table[hash(key) % BUCKETS];
    while (e != NULL && strcmp(e->key, key) != 0)
        e = e->next;
    return e;
}

void clear(struct entry *table[]) {
    for (int i = 0; i < BUCKETS; i++)
        while (table[i] != NULL) {
            struct entry *next = table[i]->next;
            free(table[i]);
            table[i] = next;
        }
}

int main(void) {
    struct entry *table[BUCKETS] = {NULL};
    insert(table, "sun", 1);
    insert(table, "sea", 2);
    insert(table, "star", 3);
    insert(table, "moon", 4);
    struct entry *e = find(table, "sun");
    printf("sun: %d\n", e != NULL ? e->value : 0);
    e = find(table, "storm");
    printf("storm: %s\n", e != NULL ? "found" : "not found");
    clear(table);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/14-hash-2.json","config":{"etiqueta":"chaining","idea":"Each bucket is a list. Inserting means going to the front of your bucket's list; searching means going through that list only.","titulo":"Seven buckets, four keys"}}
```

`table` starts with its 7 pointers set to `NULL`: with `= {NULL}`, C sets to zero all the ones that aren't named. `insert` works out the bucket and puts the new entry at the front of its list, like `new_node` in chapter 11: it is the fastest way, there is nothing to go through.

“moon” arrives at bucket 2 when “sun” is already there, and goes in front. That is why `find` looks first at “moon”, which isn't the one, and then at “sun”: two comparisons, and line 56 prints `sun: 1`. “storm” goes to bucket 6, where there is only “star”. That isn't it, the list ends and `find` returns `NULL`: `storm: not found`.

The keys are compared with `strcmp`, not with `==`, because `==` compares addresses (chapter 8). And on line 35, `e != NULL` goes before `e->key`: it is the order from chapter 13. The keys in the entries point to the program's literals, which don't move: in the viewer, each one has its arrow to `"sun"` or to `"sea"`, read-only.

### 3 · Counting words

With a hash table, counting how many times each word appears in a text means looking it up: if it is already there, you add one to its value; if not, you insert it with a 1.

:::{tip} Predict
The text is “the sun and the sea and the sky”. “the” and “sun” land in the same bucket, 2. In what order does the loop on line 52 print the words?
:::

```c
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

int main(void) {
    const char *text[] = {"the", "sun", "and", "the", "sea", "and", "the", "sky"};
    struct entry *table[BUCKETS] = {NULL};
    for (int i = 0; i < 8; i++)
        count(table, text[i]);
    for (int i = 0; i < BUCKETS; i++)
        for (struct entry *e = table[i]; e != NULL; e = e->next)
            printf("%s %d\n", e->key, e->value);
    clear(table);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/14-hash-3.json","config":{"etiqueta":"counting","idea":"To count, you look for the word in its bucket: if it is there, you add one; if not, you add it with a 1. Each word costs as much as its list is long.","titulo":"Five different words, eight in total"}}
```

It prints `sea 1`, `sun 1`, `the 3`, `and 2` and `sky 1`. The numbers are right; the order is neither that of the text nor alphabetical: it is that of the buckets, 0, 2, 4 and 5, and within each one, from the last to arrive to the first. A hash table keeps each thing where its number says, and remembers nothing else.

In the viewer, the second time “and” arrives, `count` finds its entry in bucket 4 on the first try and only changes its `value`: there is no `malloc`. At the end there are 5 blocks on the heap, one per different word, and `clear` frees them all.

### 4 · A table that grows

If each bucket has a few keys, looking one up is almost going straight to it. But with 7 buckets and 1000 keys, each list would have about 143: it would be going through lists all over again. What matters is the **load factor**, the keys divided by the buckets: it is how long each list is, on average.

That is why a table that is going to grow has to be able to change size. Here the buckets are an array on the heap, and the table grows when it has as many keys as buckets.

:::{tip} Predict
The table starts with 3 buckets, and “sun” and “earth” both land in bucket 2. When the fourth key arrives, it grows to 7. Are “sun” and “earth” still together?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct entry {
    const char *key;
    int value;
    struct entry *next;
};

struct table {
    struct entry **buckets;
    int n_buckets;
    int n;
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
    int new_size = 2 * t->n_buckets + 1;
    struct entry **c = calloc(new_size, sizeof(struct entry *));
    if (c == NULL)
        exit(1);
    for (int i = 0; i < t->n_buckets; i++)
        while (t->buckets[i] != NULL) {
            struct entry *e = t->buckets[i];
            t->buckets[i] = e->next;
            unsigned long j = hash(e->key) % new_size;
            e->next = c[j];
            c[j] = e;
        }
    free(t->buckets);
    t->buckets = c;
    t->n_buckets = new_size;
}

void insert(struct table *t, const char *key, int value) {
    if (t->n == t->n_buckets)
        grow(t);
    unsigned long i = hash(key) % t->n_buckets;
    struct entry *e = malloc(sizeof(struct entry));
    if (e == NULL)
        exit(1);
    e->key = key;
    e->value = value;
    e->next = t->buckets[i];
    t->buckets[i] = e;
    t->n++;
}

int main(void) {
    struct table t = {calloc(3, sizeof(struct entry *)), 3, 0};
    if (t.buckets == NULL)
        return 1;
    insert(&t, "sun", 1);
    insert(&t, "earth", 2);
    insert(&t, "star", 3);
    insert(&t, "sea", 4);
    printf("%d keys in %d buckets\n", t.n, t.n_buckets);
    for (int i = 0; i < t.n_buckets; i++)
        while (t.buckets[i] != NULL) {
            struct entry *next = t.buckets[i]->next;
            free(t.buckets[i]);
            t.buckets[i] = next;
        }
    free(t.buckets);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/14-hash-4.json","config":{"etiqueta":"growing","idea":"When the number of buckets changes, the remainders change too: every key has to be placed again. The entries aren't copied, they only change lists.","titulo":"From 3 to 7 buckets"}}
```

With 3 buckets, “sun” and “earth” go to bucket 2 and “star” goes to 0. When “sea” is inserted, `n` is 3, the same as `n_buckets`, and `grow` uses `calloc` to ask for an array of 7 pointers, all set to zero: on this computer, as on almost all of them, a pointer with all its bytes set to zero is `NULL`.

Then it takes the entries out of the old buckets one by one and puts them in their new bucket. With 7 buckets, the remainders have to be worked out again: “sun” gets 2 once more, but “earth” gets 0. They are no longer together. That is why a `realloc` like the one in chapter 10 isn't enough: with more buckets, almost every key changes places.

Look at the heap while it grows: the entries are the same blocks as before, at the same addresses, and only their `next` arrows change. The only new thing is the array of 7 buckets, and the one of 3 is freed on line 38. “sea” arrives when the table is already big, at bucket 0, in front of “earth”. Its entry takes the spot left by the old array: the heap makes use of the gap, as in chapter 10, and it is block 1 again. Line 65 prints `4 keys in 7 buckets`.

Growing means placing everything again, but since the table more than doubles each time, it happens rarely: from 3 to 1000 keys, only 8 times. Spread over all the insertions, it comes to very little for each one.

### 5 · A hash function that only adds

Not all hash functions spread the keys equally well.

:::{tip} Predict
`sum` only adds the codes of the letters. “stop”, “spot”, “post” and “tops” are inserted. Which buckets do they land in? How many comparisons does it take to find “stop”?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define BUCKETS 7

struct entry {
    const char *key;
    struct entry *next;
};

unsigned long sum(const char *s) {
    unsigned long h = 0;
    while (*s != '\0') {
        h = h + (unsigned char) *s;
        s++;
    }
    return h;
}

void insert(struct entry *table[], const char *key) {
    unsigned long i = sum(key) % BUCKETS;
    struct entry *e = malloc(sizeof(struct entry));
    if (e == NULL)
        exit(1);
    e->key = key;
    e->next = table[i];
    table[i] = e;
}

int comparisons(struct entry *table[], const char *key) {
    int times = 0;
    for (struct entry *e = table[sum(key) % BUCKETS]; e != NULL; e = e->next) {
        times++;
        if (strcmp(e->key, key) == 0)
            break;
    }
    return times;
}

void clear(struct entry *table[]) {
    for (int i = 0; i < BUCKETS; i++)
        while (table[i] != NULL) {
            struct entry *next = table[i]->next;
            free(table[i]);
            table[i] = next;
        }
}

int main(void) {
    const char *keys[] = {"stop", "spot", "post", "tops"};
    struct entry *table[BUCKETS] = {NULL};
    for (int i = 0; i < 4; i++)
        insert(table, keys[i]);
    printf("stop: bucket %lu, %d comparisons\n",
           sum("stop") % BUCKETS, comparisons(table, "stop"));
    clear(table);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/14-hash-5.json","config":{"etiqueta":"bad function","idea":"If many keys give the same number, they land in the same bucket and the table turns into a list.","titulo":"Four anagrams, one bucket"}}
```

The four words have the same letters, so they add up to the same, 454, and all four go to bucket 6. The other six buckets stay empty. “stop” was the first to go in, so it is the last one in the list, and line 55 prints `stop: bucket 6, 4 comparisons`. It is a linked list with six pointers too many.

With djb2, the order of the letters counts: the same four words land in buckets 4, 6, 4 and 5. A good hash function changes the number a lot even if the key changes very little.

And some people cause collisions on purpose: if someone knows which function a server uses, they can send it thousands of keys that land in the same bucket and make it extremely slow. That is why Python and Rust mix a random number into their hash function, a different one each time the program starts: from outside, there is no way to know where each key lands.

::::{div}
:class: afondo
### 6 · Without lists: looking for the next free one

There is another way to resolve collisions, without nodes or `malloc`: if the bucket is taken, you try the next one, and the next, wrapping around when you get to the end. It is **open addressing** with **linear probing**. Here the table is an array of keys, and `NULL` is a free slot.

:::{tip} Predict
“sky” and “fire” go to bucket 5, and “star” goes to 6. Where does each one end up? Then “fire” is erased by setting its slot to `NULL`. What does line 50 print?
:::

```c
#include <stdio.h>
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

void insert(const char *table[], const char *key) {
    unsigned long i = hash(key) % BUCKETS;
    while (table[i] != NULL)
        i = (i + 1) % BUCKETS;
    table[i] = key;
}

int contains(const char *table[], const char *key) {
    unsigned long i = hash(key) % BUCKETS;
    while (table[i] != NULL) {
        if (strcmp(table[i], key) == 0)
            return 1;
        i = (i + 1) % BUCKETS;
    }
    return 0;
}

void erase(const char *table[], const char *key) {
    unsigned long i = hash(key) % BUCKETS;
    while (table[i] != NULL) {
        if (strcmp(table[i], key) == 0) {
            table[i] = NULL;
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
    printf("star: %d\n", contains(table, "star"));
    erase(table, "fire");
    printf("star: %d\n", contains(table, "star"));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/14-hash-6.json","config":{"etiqueta":"linear probing","idea":"If the slot is taken, you try the next one. To search you follow the same path, and an empty slot says that the key isn't there.","titulo":"A gap where there shouldn't be one"}}
```

“sky” stays in 5. “fire” finds it taken and moves on to 6. “star” finds 6 taken and, since `(6 + 1) % 7` is 0, wraps around and ends up in 0, like the circular queue in chapter 12. In the viewer, each slot of `table` has its arrow to the literal it stores.

`contains` follows the same path that `insert` followed. For “star” it starts at 6, sees “fire”, moves on to 0 and finds it: line 48 prints `star: 1`. To know that a key isn't there, it is enough to get to an empty slot: if the key existed, `insert` would have put it there or earlier.

That is why you can't just erase. `erase` sets slot 6 to `NULL`, and now `contains` starts at 6, sees it empty and stops: `star: 0`, even though “star” is still in 0. The gap has cut the path. The solution is to leave a mark in the erased slot, a **tombstone**, that says “there was something here, keep looking” (exercise 7).

Probing has another limit: the table can never be completely full, or `insert` would go around forever. Real tables grow much earlier: Python's `dict` grows when it is two thirds full.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| The table | By hand: an array of buckets | `dict` (and `set`) | `HashMap` (and `HashSet`) |
| Collisions | Lists in each bucket, or the next free one | The next free one, along a path that mixes bits of the number | The next free one, looking at several slots at once |
| Growing | By hand | Automatic, when it is two thirds full | Automatic |
| The hash function | The one you write, always the same | With a random number on each run | SipHash 1-3, with random keys |
| When you go through it | The order of the buckets | The order in which they were inserted | Any order |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. When you count “the sun and the sea and the sky”, Python's `dict` gives `{'the': 3, 'sun': 1, 'and': 2, 'sea': 1, 'sky': 1}`: since Python 3.7, a `dict` remembers the order in which the keys went in. Rust's `HashMap` promises no order, and to print it in order you have to sort it first. In Python, `hash("sun")` gives a different number on each run, unless you set the variable `PYTHONHASHSEED`.
:::

## Connections

- The `Hash Join` plan in [chapter 7 of the SQL book](https://sql.antonychanes.com/en/chapters/join) is this: PostgreSQL puts one of the tables into a hash table keyed by the column in the `ON` and looks up each row of the other one in it.
- The project in chapter 26 counts the words of a whole book with a table like the one in section 3. There the words come from a file, and each key has to be a copy (exercise 8).

## What is still missing

The table counts well, but it prints the words in the order of their buckets: `sea`, `sun`, `the`, `and`, `sky`. To see the most repeated ones first you have to sort them by their number, and to sort `struct` by one of their fields, the C library has `qsort`. The catch is that `qsort` doesn't know what “greater” means in your data: you have to give it a function that decides. Passing a function to another function is chapter 15: function pointers.

## Exercises

1. **By hand.** Work out djb2 for “the”, knowing that `t` is 116, `h` is 104 and `e` is 101. Which bucket does it land in, out of 7?

2. **`==` instead of `strcmp`.** In the program in section 3, change `strcmp(e->key, word) == 0` to `e->key == word`. Does it still count properly? And if each word were a copy made with `strdup`?

3. **How many times it grows.** With the table in section 4, which starts with 3 buckets, how many times does it grow when you insert 1000 keys? How many buckets does it end up with? And how long would each list be if it stayed at 7?

4. **Eight buckets.** Work out djb2 for “stop”, “spot”, “post” and “tops”, and the remainder when you divide by 8. What happens? Why? *Hint: 33 = 4 · 8 + 1.*

5. **Forgetting to clear.** Remove `clear(table)` from section 3 and compile it with `-fsanitize=address`. How many bytes are lost, and why those?

6. **The fullest bucket.** Write `int longest(struct entry *table[])`, which returns how long the longest list is. What does it give with the text in section 3? And with the four anagrams, using djb2?

::::{div}
:class: afondo
7. **Tombstones.** Fix section 6 with a mark, `static const char DELETED[] = "";`: `erase` puts `DELETED` instead of `NULL`, `contains` skips the marked slots without stopping and `insert` can reuse them. Check that “star” is found after you erase “fire”, and see where “boat” goes, which lands in bucket 5.

8. **A key that moves.** Read the words of the phrase with `sscanf(phrase, "%15s%n", word, &used)` into a `char word[16]` and count each one with `count(table, word)`. What does it print? Fix it by storing in each entry a copy made with `strdup`.
::::

## Answers

1. 5381 · 33 + 116 = 177,689, then 177,689 · 33 + 104 = 5,863,841, and 5,863,841 · 33 + 101 = 193,506,854. Since 193,506,854 = 7 · 27,643,836 + 2, it lands in bucket 2, the one section 3 gives to “the”.
2. With the literals it still counts properly, but by chance: GCC stores each literal only once, so the three `"the"` in the text are the same address, like the `"Home" == "Home"` in chapter 8. With copies, each “the” has its own address, `==` never sees them as equal and you get three `the 1` and two `and 1`.
3. It grows 8 times: 3, 7, 15, 31, 63, 127, 255, 511 and 1023 buckets, with a final load factor of 0.98. With 7 buckets, each list would have 1000 / 7 ≈ 143 on average.
4. All four give remainder 3: with 8 buckets, djb2 sends them all to the same one, like `sum`. Multiplying by 33 = 4 · 8 + 1 doesn't change the remainder when you divide by 8, so the final remainder only depends on 5381 and on the sum of the letters, not on their order. The same happens with 2, 4, 16 or 32 buckets. That is why the tables in this chapter have 7 buckets, and the one in section 4 grows to an odd number.
5. LeakSanitizer says `120 byte(s) leaked in 5 allocation(s)`: the 5 entries, one per different word, of 24 bytes each: the pointer to the key, the `int`, 4 bytes of padding and the `next` pointer.
6. `int longest(struct entry *table[]) { int maximum = 0; for (int i = 0; i < BUCKETS; i++) { int len = 0; for (struct entry *e = table[i]; e != NULL; e = e->next) len++; if (len > maximum) maximum = len; } return maximum; }`. With the text, 2: “sun” and “the”. With the anagrams and djb2, also 2: “stop” and “post”. With `sum` it would be 4.

::::{div}
:class: afondo
7. `contains` and `erase` check `table[i] != DELETED` before the `strcmp`, and `insert` also stops at a `DELETED` slot. Now “star” is found and “fire” isn't, and “boat”, which lands in 5, taken by “sky”, ends up in 6, the one with the tombstone. The mark is recognized by its address, not by its contents. The complete solution is in [`checks/14-hash-tables-g.c`](https://github.com/achanesespigares/c-acinstitut/blob/main/en/checks/14-hash-tables-g.c), in the book's repository.
8. It prints `sky 1`, `sky 4`, `sky 2` and `sky 1`: all the entries store the same address, that of `word`, which holds another word on each pass. At the end they all say “sky”. And “sun” never gets inserted: when it was looked up in bucket 2, the entry for “the” already said “sun”, and `count` added one to it. With `e->key = strdup(word);` each entry has its own copy on the heap, and `clear` has to free it before the entry. `strdup` has been in the standard library since C23, in `<string.h>`. The solution is in [`checks/14-hash-tables-h.c`](https://github.com/achanesespigares/c-acinstitut/blob/main/en/checks/14-hash-tables-h.c).
::::
