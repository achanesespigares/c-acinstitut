---
title: "Project: writing your own malloc"
subtitle: A heap made by hand, with headers, holes and a list
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

Since chapter 10, each program that needed memory has asked `malloc` for it, and given it back with `free`. Chapter 20 took a look inside: in front of each block there was a header with its size, and the freed blocks ended up in a list, the tcache. The *Don Quixote* program, in chapter 26, called `malloc` more than 45,000 times.

But `malloc` isn't magic: it is a C function, written in C, that belongs to the library. This last project writes one, from scratch, and at the end puts it to work in the *Don Quixote* program.

## The question

Where does the memory that `malloc` returns come from? How does `free` know the size of the block it is given, if all it gets is an address? What does it do with the block so that it can be used again? And why is it that sometimes there is plenty of free memory and a block still doesn't fit?

## The idea

A memory allocator is an administrator. It has a big piece of memory, the **heap**, and it hands it out in blocks to whoever asks for them. Here the heap will be a global array, like the ones in chapter 17: when the program starts it is already there, whole and with nothing handed out.

To hand it out properly you need four ideas:

1. **A header** in front of each block, with its size. That way `free` knows how big a block is just from its address: the header is right before it.
2. **A free list**, which links the chunks of the heap that nobody is using. `malloc` searches it for a chunk that is big enough, and `free` puts the blocks back in it.
3. **Splitting and joining.** If the free chunk is bigger than needed, it is split, and what is left over stays free. When a block that is right next to another free chunk is freed, they are joined into a bigger one.
4. **Aligning.** A `malloc` has to return addresses where any type fits: on x86-64, multiples of 16, which is the value of `alignof(max_align_t)` (chapter 9).

It is the same idea that glibc's `malloc` uses, on a small scale. The design of this allocator, with the heap split into units the size of a header and a list sorted by address, comes from the one that Kernighan and Ritchie wrote in *The C Programming Language*.

## Building it

The first section starts with the simplest possible allocator, one that doesn't know how to free. The second gives it headers and a list, and the third shows what happens when the heap fills up with holes. The fourth and the fifth watch it and test it with the tools from Part V. The sixth, In depth, really calls it `malloc` and puts it to work in the *Don Quixote* program.

### 1 · A heap that only grows

:::{tip} Predict
The heap is 64 bytes, and each block is rounded up to a multiple of 16. 12, 6 and 8 bytes are requested. Will 32 more fit afterward?
:::

```c
#include <stdio.h>
#include <stddef.h>
#include <string.h>

#define SIZE 64

alignas(max_align_t) static unsigned int heap[SIZE / 4];
static size_t top = 0;

void *my_malloc(size_t n) {
    n = (n + 15) & ~(size_t) 15;
    void *p = NULL;
    if (n <= SIZE - top) {
        p = (char *) heap + top;
        top += n;
    }
    return p;
}

void my_free(void *p) {
    (void) p;
}

int main(void) {
    int *a = my_malloc(3 * sizeof(int));
    a[0] = 10;
    a[1] = 20;
    a[2] = 30;
    char *s = my_malloc(6);
    strcpy(s, "home");
    double *d = my_malloc(sizeof(double));
    *d = 2.5;
    my_free(a);
    int *b = my_malloc(32);
    printf("%s %.1f, and 32 more bytes: %s\n", s, *d, b == NULL ? "NULL" : "yes");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/27-tu-malloc-1.json","config":{"etiqueta":"top","idea":"my_malloc returns the address of the top, and moves it up. The 12, 6 and 8 bytes take up 16 each: the top gets to 48, and 32 more bytes no longer fit. my_free does nothing.","titulo":"A heap of 64 bytes"}}
```

The heap is an array of 64 bytes, `heap`, and `top` says how many have already been handed out. `my_malloc` rounds what it is asked for up to a multiple of 16, with the mask from exercise 6 in chapter 18: it adds 15 and turns off the 4 low bits. If it fits, it returns the address of the top and moves it up; if not, it returns `NULL`. That is all.

`alignas(max_align_t)` makes the array start at an address that is a multiple of 16. Since each block takes up a multiple of 16, they all start at a multiple of 16 too, and any type fits in them: an `int`, a `double`, a pointer. That is why the 12 bytes of `a` take up 16, and the 6 of `s`, another 16.

The array is of `unsigned int` and not of `char` so that the viewer shows it as numbers, 4 bytes at a time. The three `int`s of `a` land exactly on `heap[0]`, `heap[1]` and `heap[2]`: 10, 20 and 30. The rest aren't `int`. `"home"` makes `heap[4]` 1,701,670,760: those are the bytes `68 6f 6d 65`, the letters `h`, `o`, `m` and `e`, read as a number. And the `2.5` of `d` takes up `heap[8]` and `heap[9]`, which become 0 and 1,074,003,968. It is the same heap of bytes, seen as another type (chapter 9).

After three blocks, the top is at 48, and the 32 bytes of `b` don't fit in the 16 that are left: `my_malloc` returns `NULL`. And `my_free(a)` has been no use at all: this `my_free` doesn't know how big `a` was, nor does it have anywhere to write down that those 16 bytes are free again.

This allocator, which only moves a top up, really exists: it is called an **arena** allocator. It is extremely fast, and it is useful when everything is freed at the same time at the end, for example when a request has been processed. But a general-purpose `malloc` has to be able to reuse what is freed.

### 2 · Headers and a free list

:::{tip} Predict
`a`, 12 bytes, and `s`, 6, are allocated. `a` is freed and 4 bytes are requested. Where will they land?
:::

```c
#include <stdio.h>
#include <stddef.h>
#include <string.h>

#define UNITS 8

struct unit {
    struct unit *next;
    size_t size;
};

alignas(max_align_t) static struct unit heap[UNITS] = {{NULL, UNITS}};
static struct unit *free_list = heap;

void *my_malloc(size_t n) {
    size_t u = (n + sizeof(struct unit) - 1) / sizeof(struct unit) + 1;
    struct unit **link = &free_list;
    for (struct unit *b = free_list; b != NULL; b = b->next) {
        if (b->size >= u) {
            if (b->size > u) {
                struct unit *rest = b + u;
                rest->size = b->size - u;
                rest->next = b->next;
                *link = rest;
            } else
                *link = b->next;
            b->size = u;
            b->next = NULL;
            return b + 1;
        }
        link = &b->next;
    }
    return NULL;
}

void my_free(void *p) {
    if (p == NULL)
        return;
    struct unit *b = (struct unit *) p - 1;
    struct unit *prev = NULL, *next = free_list;
    while (next != NULL && next < b) {
        prev = next;
        next = next->next;
    }
    b->next = next;
    if (next != NULL && b + b->size == next) {
        b->size += next->size;
        b->next = next->next;
    }
    if (prev != NULL && prev + prev->size == b) {
        prev->size += b->size;
        prev->next = b->next;
    } else if (prev != NULL)
        prev->next = b;
    else
        free_list = b;
}

int main(void) {
    int *a = my_malloc(3 * sizeof(int));
    a[0] = 10;
    a[1] = 20;
    a[2] = 30;
    char *s = my_malloc(6);
    strcpy(s, "home");
    my_free(a);
    int *c = my_malloc(sizeof(int));
    *c = 7;
    printf("%d %s, c in unit %td\n", *c, s, (struct unit *) c - heap);
    my_free(s);
    my_free(c);
    printf("free: %zu units\n", free_list->size);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/27-tu-malloc-2.json","config":{"etiqueta":"list","idea":"Each block has a header unit in front of it with its size. free_list points to the first free chunk, and each free chunk points to the next one with next. The 4 bytes land in the hole left by a, and when everything is freed, the chunks join again into one of 8 units.","titulo":"Splitting, reusing, joining"}}
```

Now the heap is an array of **units** of 16 bytes, `struct unit`, and the unit is also the header: a pointer, `next`, and a size, `size`, counted in units and with the header included. At the beginning, the whole heap is a single free chunk of 8 units: `heap[0]` is `{NULL, 8}`, and `free_list`, the list of free chunks, points to it. Since they have an initial value, both are in `.data` (chapter 17). Just like the tcache in chapter 20, the list needs no memory of its own: each free chunk stores in its header, in `next`, the address of the next one.

`my_malloc(12)` calculates how many units it needs: one for the 12 bytes, rounding up, and another one for the header. That makes 2. It goes through the list and takes the **first** chunk where they fit, the one of 8. Since there is room to spare, it **splits** it: units 0 and 1 are the block, and what is left, from unit 2 on, is a free chunk of 6, which takes its place in the list. It returns `b + 1`, the unit that comes after the header: with the pointer arithmetic from chapter 7, that is 16 bytes further on. That is why `a` points to `heap[1]`.

`my_free(a)` does the calculation the other way around: `(struct unit *) p - 1` is the header, and the size is in it. The free list is **sorted by address**, so `my_free` goes through it until it finds the block's place, between `prev` and `next`, and puts it there. Then it looks at both sides: if the block ends right where `next` starts, or starts right where `prev` ends, it **joins** them into one.

With `a` freed, the list has two chunks: the one of `a`, of 2 units, and the one behind `s`, of 4. `my_malloc(4)` needs 2, and the first chunk in the list will do: `c` lands in unit 1, where `a` was. Look at that unit in memory: the viewer shows it as a header, but it isn't one. What it holds is the `int` values of `a` and `c`, read as if they were `next` and `size`.

At the end, `my_free(s)` joins the block of `s` with the chunk of 4 that it had behind it, and `my_free(c)` joins its own with that one of 6. The list has a single chunk of 8 units again, as at the beginning.

### 3 · Holes that are no use

:::{tip} Predict
The heap is full, with four blocks of 2 units. The first and the third are freed: there are 4 free units. Does a block of 40 bytes, which needs 4, fit?
:::

```c
#include <stdio.h>
#include <stddef.h>

#define UNITS 8

struct unit {
    struct unit *next;
    size_t size;
};

alignas(max_align_t) static struct unit heap[UNITS] = {{NULL, UNITS}};
static struct unit *free_list = heap;

void *my_malloc(size_t n) {
    size_t u = (n + sizeof(struct unit) - 1) / sizeof(struct unit) + 1;
    struct unit **link = &free_list;
    for (struct unit *b = free_list; b != NULL; b = b->next) {
        if (b->size >= u) {
            if (b->size > u) {
                struct unit *rest = b + u;
                rest->size = b->size - u;
                rest->next = b->next;
                *link = rest;
            } else
                *link = b->next;
            b->size = u;
            b->next = NULL;
            return b + 1;
        }
        link = &b->next;
    }
    return NULL;
}

void my_free(void *p) {
    if (p == NULL)
        return;
    struct unit *b = (struct unit *) p - 1;
    struct unit *prev = NULL, *next = free_list;
    while (next != NULL && next < b) {
        prev = next;
        next = next->next;
    }
    b->next = next;
    if (next != NULL && b + b->size == next) {
        b->size += next->size;
        b->next = next->next;
    }
    if (prev != NULL && prev + prev->size == b) {
        prev->size += b->size;
        prev->next = b->next;
    } else if (prev != NULL)
        prev->next = b;
    else
        free_list = b;
}

size_t count_free(void) {
    size_t n = 0;
    for (struct unit *b = free_list; b != NULL; b = b->next)
        n += b->size;
    return n;
}

int main(void) {
    char *a = my_malloc(16);
    char *b = my_malloc(16);
    char *c = my_malloc(16);
    char *d = my_malloc(16);
    my_free(a);
    my_free(c);
    printf("%zu units free\n", count_free());
    char *e = my_malloc(40);
    printf("40 bytes: %s\n", e == NULL ? "NULL" : "yes");
    my_free(b);
    e = my_malloc(40);
    printf("40 bytes: %s\n", e == NULL ? "NULL" : "yes");
    my_free(d);
    my_free(e);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/27-tu-malloc-3.json","config":{"etiqueta":"holes","idea":"There are 4 free units, but they are two holes of 2, separated by b. my_malloc(40) needs 4 in a row and returns NULL. When b is freed, the three chunks join into one of 6, and then it does fit.","titulo":"Free memory that can't be used"}}
```

The four blocks fill the heap, and the free list becomes empty: `free_list` is `NULL`. When `a` and `c` are freed, two holes of 2 units are left, separated by `b`. There are 4 free units, but not 4 **in a row**, and a block can't be split into two places: `my_malloc(40)` returns `NULL`.

This is called **fragmentation**: there is free memory, but in chunks that are too small. When `b` is freed, `my_free` joins it with the hole in front and with the one behind, into a single chunk of 6 units, and now `my_malloc(40)` does find room, at the beginning.

That is why free chunks have to be joined. Without joining them, a heap that had been in use for a while would end up full of small holes, and nothing big would fit even if nearly everything were free. The list sorted by address makes it easy: two chunks that are next to each other in memory are also one after the other in the list.

### 4 · When the mistake is inside

:::{tip} Predict
`name` has 8 bytes, and a string of 26 is copied into it. Will ASan find the mistake? And Valgrind?
:::

```c
#include <stdio.h>
#include <stddef.h>
#include <string.h>

#define UNITS 8

struct unit {
    struct unit *next;
    size_t size;
};

alignas(max_align_t) static struct unit heap[UNITS] = {{NULL, UNITS}};
static struct unit *free_list = heap;

void *my_malloc(size_t n) {
    size_t u = (n + sizeof(struct unit) - 1) / sizeof(struct unit) + 1;
    struct unit **link = &free_list;
    for (struct unit *b = free_list; b != NULL; b = b->next) {
        if (b->size >= u) {
            if (b->size > u) {
                struct unit *rest = b + u;
                rest->size = b->size - u;
                rest->next = b->next;
                *link = rest;
            } else
                *link = b->next;
            b->size = u;
            b->next = NULL;
            return b + 1;
        }
        link = &b->next;
    }
    return NULL;
}

void my_free(void *p) {
    if (p == NULL)
        return;
    struct unit *b = (struct unit *) p - 1;
    struct unit *prev = NULL, *next = free_list;
    while (next != NULL && next < b) {
        prev = next;
        next = next->next;
    }
    b->next = next;
    if (next != NULL && b + b->size == next) {
        b->size += next->size;
        b->next = next->next;
    }
    if (prev != NULL && prev + prev->size == b) {
        prev->size += b->size;
        prev->next = b->next;
    } else if (prev != NULL)
        prev->next = b;
    else
        free_list = b;
}

size_t count_free(void) {
    size_t n = 0;
    for (struct unit *b = free_list; b != NULL; b = b->next)
        n += b->size;
    return n;
}

int main(void) {
    char *name = my_malloc(8);
    int *grades = my_malloc(2 * sizeof(int));
    grades[0] = 7;
    grades[1] = 9;
    strcpy(name, "Maximilian Harcourt-Jones");
    printf("%s: %d and %d\n", name, grades[0], grades[1]);
    my_free(grades);
    my_free(name);
    printf("free: %zu units out of %d\n", count_free(), UNITS);
    char *big = my_malloc(100);
    printf("my_malloc(100): %s\n", big != NULL ? "granted" : "NULL");
    return 0;
}
```

```{anywidget} ../widgets/vigilancia.mjs
{"archivo":"datos/vigilancia/27-tu-malloc-4.json","config":{"etiqueta":"headers","idea":"strcpy writes 26 bytes in a block of 16 and overwrites the header of grades: its size goes from 2 to 115. Neither ASan nor Valgrind sees it, because it all happens inside the array. ASan only warns you later, when my_malloc is already writing outside it.","titulo":"A heap of 8 units with 121 free","ejecuciones":["sin","asan","valgrind"],"notas":{"sin":"The program ends normally, and what it prints makes no sense: 121 free units in a heap of 8, and 100 bytes granted in a heap of 128.","asan":"The real mistake happened at line 71, with <code>strcpy</code>. ASan warns you much later, in <code>my_malloc</code>, when the heap was already broken.","valgrind":"Valgrind doesn't check global arrays (chapter 23), and it knows nothing about <code>my_malloc</code>: as far as it is concerned, nothing has happened."}}}
```

`my_malloc(8)` gives `name` 2 units: the header and 16 bytes. But `"Maximilian Harcourt-Jones"` is 25 characters and the `'\0'`, 26 bytes. The 10 that are left over land in the next unit, which is the **header** of `grades`: 8 bytes go to its `next`, and the `s` lands in the first byte of its `size`, which goes from 2 to 115, the code of the `s`.

Nothing fails yet: the name and the grades are printed correctly. But the heap is broken. `my_free(grades)` puts a chunk of 115 units into the list, and `my_free(name)` joins it with its own, of 2: according to the list, with the 4 that were still free, there are 121 free units in a heap of 8. `my_malloc(100)`, which needs 8, finds plenty of room, splits the chunk, and writes the header of the rest in unit 8, outside the array.

ASan and Valgrind did find this mistake in chapter 23, with glibc's `malloc`. Here they don't see it, because they bring their own `malloc` and watch its blocks, not those of `my_malloc`. To them, `heap` is an array of 128 bytes, and `strcpy` writes inside it: that is correct. ASan only warns you when `my_malloc` writes **outside** the array, a `global-buffer-overflow` 8 bytes after `heap`, at the line that splits the chunk. It is the symptom, far from the cause. Valgrind doesn't even see that, because it doesn't check global arrays.

An allocator of your own is responsible for its own mistakes. You can tell ASan which parts of the heap mustn't be touched (exercise 7), but the safest thing is to test it a lot.

### 5 · Testing the allocator

:::{tip} Predict
The tests check that the blocks are aligned, that they don't overlap, that what is freed is reused and that every unit is back at the end. Which lines will be left without running?
:::

```c
#include <stdio.h>
#include <stddef.h>
#include <stdint.h>
#include <string.h>

#define UNITS 16

struct unit {
    struct unit *next;
    size_t size;
};

alignas(max_align_t) static struct unit heap[UNITS] = {{NULL, UNITS}};
static struct unit *free_list = heap;

void *my_malloc(size_t n) {
    size_t u = (n + sizeof(struct unit) - 1) / sizeof(struct unit) + 1;
    struct unit **link = &free_list;
    for (struct unit *b = free_list; b != NULL; b = b->next) {
        if (b->size >= u) {
            if (b->size > u) {
                struct unit *rest = b + u;
                rest->size = b->size - u;
                rest->next = b->next;
                *link = rest;
            } else
                *link = b->next;
            b->size = u;
            b->next = NULL;
            return b + 1;
        }
        link = &b->next;
    }
    return NULL;
}

void my_free(void *p) {
    if (p == NULL)
        return;
    struct unit *b = (struct unit *) p - 1;
    struct unit *prev = NULL, *next = free_list;
    while (next != NULL && next < b) {
        prev = next;
        next = next->next;
    }
    b->next = next;
    if (next != NULL && b + b->size == next) {
        b->size += next->size;
        b->next = next->next;
    }
    if (prev != NULL && prev + prev->size == b) {
        prev->size += b->size;
        prev->next = b->next;
    } else if (prev != NULL)
        prev->next = b;
    else
        free_list = b;
}

void *my_realloc(void *p, size_t n) {
    if (p == NULL)
        return my_malloc(n);
    struct unit *b = (struct unit *) p - 1;
    size_t room = (b->size - 1) * sizeof(struct unit);
    if (n <= room)
        return p;
    void *q = my_malloc(n);
    if (q != NULL) {
        memcpy(q, p, room);
        my_free(p);
    }
    return q;
}

size_t count_free(void) {
    size_t n = 0;
    for (struct unit *b = free_list; b != NULL; b = b->next)
        n += b->size;
    return n;
}

static int failures = 0;

static void check(int ok, const char *what) {
    printf("%s %s\n", ok ? "ok    " : "FAIL  ", what);
    if (!ok)
        failures++;
}

#define CHECK(e) check((e), #e)

int main(void) {
    char *a = my_malloc(10);
    char *b = my_malloc(10);
    CHECK(a != NULL && b != NULL);
    CHECK((uintptr_t) a % alignof(max_align_t) == 0);
    CHECK(b - a >= 10);
    uintptr_t where = (uintptr_t) a;
    my_free(a);
    char *c = my_malloc(10);
    CHECK((uintptr_t) c == where);
    CHECK(my_malloc(300) == NULL);
    strcpy(b, "home");
    char *d = my_realloc(b, 40);
    CHECK(d != NULL && strcmp(d, "home") == 0);
    CHECK(my_realloc(d, 8) == d);
    my_free(c);
    my_free(d);
    CHECK(count_free() == UNITS);
    my_free(NULL);
    CHECK(count_free() == UNITS);
    printf("%d failed\n", failures);
    return failures != 0;
}
```

```{anywidget} ../widgets/pruebas.mjs
{"archivo":"datos/pruebas/27-tu-malloc-5.json","config":{"etiqueta":"tests","idea":"Nine tests, one for each promise the allocator makes: aligning, not overlapping, reusing, saying NULL if it doesn't fit, keeping the contents in my_realloc and getting every unit back at the end. They pass, with the sanitizers too.","titulo":"What a malloc promises","ejecuciones":[{"nombre":"Tests"},{"nombre":"With sanitizers","opciones":["-fsanitize=address,undefined"]}]}}
```

A `malloc` makes few promises, but it has to keep them all. The block is aligned to 16, `alignof(max_align_t)`. Two live blocks don't overlap. What is freed is used again. If there is no room, it returns `NULL`. And `my_realloc` keeps what was in the block: if the new block fits in the old one, it leaves it where it is; if not, it allocates another one, copies and frees the old one.

There are two tests that look inside. `count_free` adds up the chunks in the list, and at the end, with everything freed, they have to be the 16 units: if `my_free` didn't join the chunks, the sum would come out the same, and these tests wouldn't notice. It would take one more, asking for a big block at the end: `CHECK(my_malloc(240) != NULL)`. And to check that `c` lands where `a` was, the address is stored beforehand as a number, in `where`: after `my_free(a)`, the value of `a` can no longer be used, not even to compare it.

They all pass, with ASan and UBSan too, which don't have much to watch here: everything happens inside `heap`. gcov says that three lines are left without running: line 87, which is only used when a test fails, and two cases that no test has visited, lines 55 and 62 (exercise 6).

::::{div}
:class: afondo
### 6 · Your malloc in Don Quixote

:::{tip} Predict
The *Don Quixote* program makes more than 45,000 allocations, and frees them all at the end. Will it be faster or slower with this allocator than with glibc's? By how much?
:::

```c
#ifndef GLIBC
#include <stdckdint.h>
#include <stddef.h>
#include <string.h>

#define UNITS (1 << 20)

struct unit {
    struct unit *next;
    size_t size;
};

alignas(max_align_t) static struct unit heap[UNITS];
static struct unit *free_list = NULL;
static bool started = false;

void *malloc(size_t n) {
    if (!started) {
        heap[0].size = UNITS;
        free_list = heap;
        started = true;
    }
    size_t u = (n + sizeof(struct unit) - 1) / sizeof(struct unit) + 1;
    struct unit **link = &free_list;
    for (struct unit *b = free_list; b != NULL; b = b->next) {
        if (b->size >= u) {
            if (b->size > u) {
                struct unit *rest = b + u;
                rest->size = b->size - u;
                rest->next = b->next;
                *link = rest;
            } else
                *link = b->next;
            b->size = u;
            b->next = NULL;
            return b + 1;
        }
        link = &b->next;
    }
    return NULL;
}

void free(void *p) {
    if (p == NULL)
        return;
    struct unit *b = (struct unit *) p - 1;
    struct unit *prev = NULL, *next = free_list;
    while (next != NULL && next < b) {
        prev = next;
        next = next->next;
    }
    b->next = next;
    if (next != NULL && b + b->size == next) {
        b->size += next->size;
        b->next = next->next;
    }
    if (prev != NULL && prev + prev->size == b) {
        prev->size += b->size;
        prev->next = b->next;
    } else if (prev != NULL)
        prev->next = b;
    else
        free_list = b;
}

void *calloc(size_t n, size_t size) {
    size_t total;
    if (ckd_mul(&total, n, size))
        return NULL;
    void *p = malloc(total);
    if (p != NULL)
        memset(p, 0, total);
    return p;
}

void *realloc(void *p, size_t n) {
    if (p == NULL)
        return malloc(n);
    struct unit *b = (struct unit *) p - 1;
    size_t room = (b->size - 1) * sizeof(struct unit);
    if (n <= room)
        return p;
    void *q = malloc(n);
    if (q != NULL) {
        memcpy(q, p, room);
        free(p);
    }
    return q;
}
#endif
```

```{anywidget} ../widgets/rendimiento.mjs
{"archivo":"datos/rendimiento/27-tu-malloc-6.json","config":{"etiqueta":"free","idea":"The Don Quixote program gives the same result with this malloc, but it takes several times as long. Nearly all the time is spent in free, going through the free list to find each block's place: the list is linked, and each step misses in the cache.","titulo":"Your malloc against glibc's","todo":true,"lineas":[48,50],"ejecuciones":[{"nombre":"Your malloc","opciones":["words.c"]},{"nombre":"glibc's","opciones":["words.c","-DGLIBC"]}],"notas":{"1":"Line 50 moves along the list about 87 million times, and nearly always misses in the cache: the free chunks are spread over more than 2 MiB, and the L1 only holds 32 KiB.","2":"With <code>-DGLIBC</code>, this file is left empty, and the program uses the usual <code>malloc</code>."}}}
```

This time the functions aren't called `my_malloc` and `my_free`: they are called `malloc`, `free`, `calloc` and `realloc`. glibc allows it. Its manual says that, to replace its `malloc` with another one, it is enough to provide those four functions, and that in a program that uses the dynamic library the program's own functions replace the library's everywhere, inside the library itself too. So the whole program uses them: the code in `words.c`, which is the program from section 4 of chapter 26 with a time measurement at the end, and also `fopen`, `printf` or `strdup`, which allocate memory internally.

The allocator is in a separate file, and GCC compiles it and links it with `words.c`, like `twice.c` in section 5 of chapter 17. It doesn't need a `.h` of its own: its functions have the same names as the ones in `<stdlib.h>`, and the declarations in that file work for them.

The heap is now 16 MiB, 1,048,576 units. With an initial value, the array would be in `.data`, and the executable would take up 16 MB. That is why it doesn't have one: it is in `.bss`, and the first call to `malloc` prepares it. `calloc` uses `ckd_mul`, from C23 (`<stdckdint.h>`), which multiplies and says whether the result doesn't fit: if somebody asks for so many elements that their size is too big for `size_t`, it returns `NULL` instead of allocating a block that is too small.

The program prints exactly the same with both `malloc`s: the allocator works. But it takes several times as long, and Cachegrind says why. Three out of every four instructions in the whole program are in `free`, in the three lines that go through the free list looking for each block's place. At the end, `clear` frees the 22,943 words in the order of the table, which isn't that of the addresses, and the list fills up with loose holes: each `free` goes through it from the beginning. That makes about 87 million steps, and each one reads the header of another chunk, in another cache line: it is the linked list from chapter 25, and nearly every step misses in the cache.

glibc's `malloc` doesn't go through anything when it frees: it leaves the block in the tcache, one list per size, and takes it out of there at the next allocation of the same size (chapter 20). It is faster, at the price of not joining right away. A `free` that doesn't go through the list is easy to write (exercise 8), and changes what you lose.

### 7 · The real malloc

glibc's `malloc` does the same as the one in this chapter, with many more pieces. Each chunk has a header with its size, and in the low bits of the size, which are always 0 because it is a multiple of 16, it stores flags such as the `P` from chapter 20. The free chunks aren't in a single list, but in several according to their size, like the tcache, so as not to go through chunks that are no use. The heap grows when necessary, asking the system for more memory with `sbrk`, and it requests blocks of more than 128 KiB separately with `mmap`, according to its manual page.

Besides, glibc's has to work with several threads at the same time. If two threads called this `my_malloc` at the same time, both could end up with the same chunk: the list is a global variable, with no protection. glibc protects its structures with locks, and if the threads get in each other's way, it creates more **arenas**, each one with its own heap and its locks, so that they don't have to wait for one another.

Its manual also explains how to replace it. Besides the four functions in this chapter, a complete replacement should provide `aligned_alloc`, `posix_memalign`, `malloc_usable_size` and a few more; it has to return addresses aligned to `alignof(max_align_t)`, and its `free` must not change `errno`. And you don't need to recompile the program: with `LD_PRELOAD`, the allocator can be in a library that is loaded before the C one. That is how allocators such as jemalloc or mimalloc are used in programs that already exist.

The tools in chapter 23 do the same. ASan brings its own `malloc`, which leaves forbidden zones around each block, and Memcheck's manual says that it intercepts the calls to `malloc`, `calloc`, `realloc` and `free`. That is why they didn't see the mistakes in `my_malloc`. Both tools have ways of being told how an allocator of your own works: in ASan, `ASAN_POISON_MEMORY_REGION` marks a zone as forbidden (exercise 7), and in Valgrind, requests such as `VALGRIND_MALLOCLIKE_BLOCK`.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Who hands out memory | `malloc`, or yours if you call it `malloc` | pymalloc, for objects of 512 bytes or less; for bigger ones, the system's `malloc` | The global allocator: the system's, or the one marked with `#[global_allocator]` |
| How you change it | By writing `malloc`, `free`, `calloc` and `realloc` | With the environment variable `PYTHONMALLOC` | With a type that implements `GlobalAlloc` |
| To see it | Cachegrind, gdb | `sys._debugmallocstats()` | An allocator that counts the calls |

Checked with Python 3.13 and Rust 1.97. In Python, `sys._debugmallocstats()` prints `Small block threshold = 512, in 32 size classes`, and it reserves the space for small objects in arenas of 1 MiB. In Rust, an allocator that wraps the system's and counts the calls to `alloc` says that a `Vec` with the strings from `0` to `9` makes 11 allocations: one per string and one for the `Vec`. And `dealloc` gets, besides the pointer, the `Layout` the block was allocated with, with its size: a Rust allocator doesn't need headers to know how big it is.
:::

## Connections

- Chapter 10 showed how to use `malloc`, `realloc` and `free`, and chapter 20, their headers on the inside.
- Chapter 9 explained alignment, and chapter 17, where global arrays go, in `.data` or in `.bss`, and how the linker chooses between two functions with the same name.
- The tools in Part V watch, test and measure the allocator, and chapter 25 explains why going through a linked list is slow.
- The program in chapter 26 is the one that puts the allocator to work.

## What is still missing

The book ends here, but something is still missing, and it is missing from all of C. In every chapter, somebody had to remember to free each block, once and only once, and not to use it afterward. When they forgot, what happened was what you saw in chapters 19 and 23: leaks, blocks used after being freed, broken heaps like the one in section 4. What if the language took care of freeing? C++ does it with destructors: each object frees what it owns when its block ends. Rust goes further, and the compiler doesn't let you use a block after freeing it. They are the next books in this collection: [C++](https://cpp.antonychanes.com) and [Rust](https://rust.antonychanes.com) (in Spanish).

## Exercises

1. **What is wasted.** In section 1, print `top` at the end of `main`. How many bytes have been requested, and how many have been used? Would `my_malloc(16)` fit instead of `my_malloc(32)`?

2. **Without rounding.** Remove the first line of `my_malloc` in section 1, the one that rounds `n`. At which address does `d` land? Compile with `-fsanitize=undefined`. What does UBSan say?

3. **How many units.** With the allocator in section 2 and the heap just started, how many units does `my_malloc(n)` use for `n` = 1, 16, 17 and 100? What is the biggest block that fits in a heap of 8 units? What does `my_malloc(0)` return?

4. **The double free.** In section 2, call `my_free(c)` twice. What happens to the list? Add to `my_free` a check that detects it: since the list is sorted, a block that is already free is `next`, or lands inside the chunk `prev`. If it detects it, have it print `my_free: double free` and call `abort`.

5. **my_calloc.** Write `void *my_calloc(size_t n, size_t size)`, which allocates `n` elements of `size` bytes set to zero, with `ckd_mul` as in section 6. What does `my_calloc(SIZE_MAX / 2, 4)` return?

6. **The missing lines.** Add to section 5 the tests that make lines 55 and 62 run. What case is each one? What does gcov say now?

::::{div}
:class: afondo
7. **Letting ASan watch the headers.** In section 4, include `<sanitizer/asan_interface.h>`. When you hand out a block, mark its header as forbidden with `ASAN_POISON_MEMORY_REGION(b, sizeof *b)`, and in `my_free`, before touching it, allow it again with `ASAN_UNPOISON_MEMORY_REGION`. Compile with ASan. Where does it warn you now, and about what?

8. **A free that doesn't go through the list.** In section 6, change `free` so that it puts the block at the beginning of the list, without going through it and without joining anything: `b->next = free_list; free_list = b;`. Does the *Don Quixote* program print the same? How long does it take? What does the program in section 3 print with this `free`?
::::

## Answers

1. `top` is 48: 26 bytes have been requested (12, 6 and 8) and 48 have been used, because each block is rounded up to 16. 16 are left, and `my_malloc(16)` would fit.
2. Without rounding, `a` takes up bytes 0 to 11, `s` bytes 12 to 17, and `d` lands at byte 18 of the heap, which isn't a multiple of 8. UBSan warns you when `*d` is written, `store to misaligned address … for type 'double', which requires 8 byte alignment`, and again when it is read in the `printf`. On x86-64 the program works, because the processor nearly always accepts misaligned addresses, but it is undefined behavior (chapter 19), and on other processors the program dies. Without rounding less is wasted: the top gets to 26, and now the 32 bytes of `b` do fit.
3. 2, 2, 3 and 8 units: one for each 16 bytes, rounding up, and the one for the header. `my_malloc(100)` needs all 8, the whole heap. The biggest block is 112 bytes, 7 units plus the header; with 113 it already returns `NULL`. `my_malloc(0)` uses 1 unit, just the header, and returns the address behind it: a pointer that isn't `NULL` but where nothing can be written. The standard lets you choose between that and `NULL`.
4. With everything freed, the list has a chunk of 8 units that starts at the header of `c`. When it is freed again, `next` is the block itself, and `b->next = next` makes it point to itself: the list becomes a circle, and a search that doesn't find room goes around it without ever ending. With the check, the program prints `my_free: double free` and ends with `SIGABRT`:

   ```c
   if (b == next || (prev != NULL && b < prev + prev->size)) {
       fprintf(stderr, "my_free: double free\n");
       abort();
   }
   ```

   The check goes right after the `while` loop. The second condition finds a block that had already been joined with the chunk in front.
5. `my_calloc(SIZE_MAX / 2, 4)` returns `NULL`: `ckd_mul` says that the product doesn't fit in `size_t`. Without that check, the multiplication would wrap around to 18,446,744,073,709,551,612. When `my_malloc` rounded that up, its calculation would wrap around again and give a single unit, just the header. Then `memset` would write outside the heap, and the program would stop with `SIGSEGV`.

   ```c
   void *my_calloc(size_t n, size_t size) {
       size_t total;
       if (ckd_mul(&total, n, size))
           return NULL;
       void *p = my_malloc(total);
       if (p != NULL)
           memset(p, 0, total);
       return p;
   }
   ```
6. Line 62 is `my_realloc(NULL, n)`, which does the same as `my_malloc(n)`: `CHECK(my_realloc(NULL, 10) != NULL)`. Line 55 is a `free` that puts the block into the list behind another free chunk that isn't right next to it: for example, allocating three blocks, `x`, `y` and `z`, and freeing `x` and then `z`. With both tests, gcov says that 98.84% of 86 lines run: only line 87 is left, the one for the tests that fail.

::::{div}
:class: afondo
7. ASan warns you at the line with `strcpy`, the cause: `use-after-poison`, `WRITE of size 26`, inside the global variable `heap`. The header of `grades` is forbidden, and `strcpy` overwrites it. An allocator that marks its headers like this lets ASan watch what it didn't see before.
8. It prints exactly the same, and it takes nearly the same time as with glibc's: `free` no longer goes through anything. In exchange, the free chunks are never joined. The *Don Quixote* program doesn't care, because it has heap to spare, but in the one from section 3 the second `my_malloc(40)` also returns `NULL`: the 6 free units are now three chunks of 2. Real allocators combine both things: they free fast, and join the chunks later, when it is necessary.
::::
