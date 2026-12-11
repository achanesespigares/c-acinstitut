#include <stdio.h>
#include <stddef.h>

int main(void) {
    size_t n = 3;
    unsigned long ul = 4;
    long long ll = 5;
    char c = 'a';
    short s = 2;
    float f = 1.5f;
    int *p = NULL;
    char *t = "x";
    unsigned u = 7;
    printf("%d %d %d %d\n", n, ul, ll, p);
    printf("%s %f %c %u\n", c, s, t, f);
    printf("%zu %lu %x\n", u, c, 2.0);
    printf("%d %d\n", t);
    printf("%p\n", u);
    printf("%ld\n", n);
    printf("%lu\n", ll);
    printf("%5.2d %-3s\n", f, u);
    return 0;
}
