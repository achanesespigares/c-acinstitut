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

void start_again(void) {
    heap[0] = (struct unit){NULL, UNITS};
    free_list = heap;
}

int main(void) {
    size_t n[] = {1, 16, 17, 100, 112, 113, 0};
    for (int i = 0; i < 7; i++) {
        start_again();
        void *p = my_malloc(n[i]);
        if (p == NULL)
            printf("my_malloc(%zu): NULL\n", n[i]);
        else
            printf("my_malloc(%zu): %zu units, in unit %td\n", n[i], ((struct unit *) p - 1)->size, (struct unit *) p - heap);
    }
    return 0;
}
