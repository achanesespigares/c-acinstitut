#include <stdckdint.h>
#include <stdint.h>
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

void *my_calloc(size_t n, size_t size) {
    size_t total;
    if (ckd_mul(&total, n, size))
        return NULL;
    void *p = my_malloc(total);
    if (p != NULL)
        memset(p, 0, total);
    return p;
}

int main(void) {
    int *a = my_malloc(4 * sizeof(int));
    for (int i = 0; i < 4; i++)
        a[i] = 99;
    my_free(a);
    int *b = my_calloc(4, sizeof(int));
    printf("in the place of a: %s; %d %d %d %d\n", b != NULL ? "yes" : "no", b[0], b[1], b[2], b[3]);
    printf("my_calloc(SIZE_MAX / 2, 4): %s\n", my_calloc(SIZE_MAX / 2, 4) == NULL ? "NULL" : "a block");
    printf("(SIZE_MAX / 2) * 4 unchecked: %zu\n", (SIZE_MAX / 2) * 4);
    return 0;
}
