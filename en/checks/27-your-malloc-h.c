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
    b->next = free_list;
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
