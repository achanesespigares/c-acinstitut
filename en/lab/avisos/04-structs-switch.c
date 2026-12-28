#include <stdio.h>

static int nobody(void) { return 1; }
static int g_spare;
int used_one;

struct p { int x; int y; };
enum color { RED, GREEN, BLUE };

void h(int a, char *s) {
    for (int i = 0; i < 3; i++) {
        int t = 1;
        int q;
    }
    int k = 0;
    k++;
    int m;
    m = 5;
    m += 1;
}

int main(void) {
    struct p a = {1};
    struct p b = {0};
    enum color c = RED;
    switch (c) {
    case RED: puts("r"); break;
    case GREEN: puts("v"); break;
    }
    char ch = 'a';
    int v[300];
    v[ch] = 1;
    int x = 3;
    if (x > 2)
        puts("a");
        puts("b");
    printf("%d %d %d\n", a.x, b.y, v[97]);
    return 0;
}
