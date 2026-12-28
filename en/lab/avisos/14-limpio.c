#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdbool.h>

struct node { int value; struct node *next; };
typedef struct { double x, y; } point;
enum day { MONDAY, TUESDAY };

static int counter;

static int twice(int x) { return 2 * x; }

int count(const char *s, char c) {
    int n = 0;
    while (*s) {
        if (*s == c) n++;
        s++;
    }
    return n;
}

int sign(int x) {
    if (x > 0) return 1;
    if (x < 0) return -1;
    return 0;
}

int day_name(enum day d) {
    switch (d) {
    case MONDAY: return 1;
    case TUESDAY: return 2;
    }
    return 0;
}

int main(int argc, char **argv) {
    int c;
    size_t n = sizeof(int);
    long l = 3;
    unsigned long ul = 4;
    long long ll = 5;
    char buf[32];
    point p = {1.0, 2.0};
    struct node *list = NULL;
    bool b = true;
    float f = 1.5f;
    for (int i = 0; i < 3; i++) {
        struct node *new_node = malloc(sizeof *new_node);
        if (!new_node) return 1;
        new_node->value = i;
        new_node->next = list;
        list = new_node;
    }
    while (list) {
        struct node *next = list->next;
        free(list);
        list = next;
    }
    snprintf(buf, sizeof buf, "%d-%s", 3, "ab");
    printf("%zu %ld %lu %lld %s %f %f %d %d\n", n, l, ul, ll, buf, p.x, f, b, argc);
    printf("%c %5.2f %-8s %08x %p %%\n", 'a', p.y, argv[0], 255u, (void *) &c);
    fprintf(stderr, "%d\n", counter + twice(2) + count("hello", 'o') + sign(-2) + day_name(MONDAY));
    c = getchar();
    while ((c = getchar()) != EOF && c != '\n') putchar(c);
    if ((c = 3)) puts("three");
    unsigned u = 3;
    if (u > 0 && n == 4) puts("ok");
    for (size_t i = 0; i < n; i++) putchar('.');
    int a[3] = {0};
    printf("%zu\n", sizeof(a) / sizeof(a[0]));
    return EXIT_SUCCESS;
}
