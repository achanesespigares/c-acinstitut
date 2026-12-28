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
    char *e = my_realloc(NULL, 10);
    CHECK(e != NULL);
    char *x = my_malloc(10), *y = my_malloc(10), *z = my_malloc(10);
    my_free(x);
    my_free(z);
    my_free(y);
    my_free(e);
    CHECK(count_free() == UNITS);
    printf("%d failed\n", failures);
    return failures != 0;
}
