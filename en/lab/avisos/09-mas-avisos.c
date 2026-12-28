#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct { int x; int y; } point;
struct pair { int a; char *b; };

int *wrong(void) {
    int arr[3] = {0};
    return arr;
}

void w(int v[], int n) {
    printf("%zu %d\n", sizeof(v) / sizeof(v[0]), n);
}

int main(int argc, char *argv[]) {
    point p = {1};
    struct pair q = {1};
    struct pair r = { .a = 1 };
    unsigned char uc = 300;
    short sh = 70000;
    signed char sc = -200;
    unsigned u = -1;
    int big = 3000000000;
    printf("%d %d %d %u %d\n", p.x, q.a, uc, u, big);
    printf("%d %d %d\n", sh, sc, r.a);
    int x = 1;
    if (x & 2 == 2) puts("a");
    if (x | 1 != 0) puts("b");
    if (x || x && x) puts("c");
    if (x << 1 + 1) puts("d");
    x;
    5;
    x + 1;
    char *s = "hello";
    if (s != "hello") puts("e");
    if (x >= 0u) puts("f");
    unsigned v = 3;
    if (v >= 0) puts("g");
    if (v < 0) puts("h");
    printf("%d\n", 1 >> 33);
    printf("%d\n", x % 0);
    printf("%ld\n", 1L << 70);
    int *pp = wrong();
    return pp[0];
}
