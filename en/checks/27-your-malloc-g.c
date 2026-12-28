#include <stdio.h>
#include <stddef.h>
#include <string.h>
#include <sanitizer/asan_interface.h>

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
            ASAN_POISON_MEMORY_REGION(b, sizeof *b);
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
    ASAN_UNPOISON_MEMORY_REGION(b, sizeof *b);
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
