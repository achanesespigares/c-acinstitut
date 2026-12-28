#include <stdio.h>

int f(int x) {
    int y;
    int z = y + 1;
    int w;
    z = w * 2;
    int v;
    return v;
}

int g(int x) {
    int y;
    if (x > 0) {
        y = 1;
    }
    return y;
}

int h(int x) {
    switch (x) {
    case 1:
        x++;
        /* fall through */
    case 2:
        x--;
    case 3:
        if (x) break; else return 2;
    case 4:
        {
            x = 1;
        }
    default:
        x = 0;
    }
    while (1) {
        x++;
    }
}

int k(int x) {
    if (x) return 1; else return 2;
}

int m(int x) {
    for (;;) { if (x) break; }
}

int main(void) {
    int a = 1, b = 2;
    if (a + b << 2) puts("x");
    if (a < b < 3) puts("and");
    if (a = b) puts("z");
    for (; a = 0;) puts("w");
    a == b ? puts("p") : puts("q");
    do { } while (b = 0);
    return f(1) + g(1) + h(1) + k(1) + m(1);
}
