#include <stdio.h>
#include <stdlib.h>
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
    if (b == next || (prev != NULL && b < prev + prev->size)) {
        fprintf(stderr, "my_free: double free\n");
        abort();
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
    my_free(c);
    printf("it shouldn't get here\n");
    return 0;
}
