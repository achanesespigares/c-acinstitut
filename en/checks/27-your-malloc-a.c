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
    printf("top: %zu\n", top);
    printf("16 more bytes: %s\n", my_malloc(16) == NULL ? "NULL" : "yes");
    return 0;
}
