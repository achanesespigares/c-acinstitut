#include <stdio.h>

static int nadie(void) { return 1; }
static int g_sin;
int usada;

struct p { int x; int y; };
enum color { ROJO, VERDE, AZUL };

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
    enum color c = ROJO;
    switch (c) {
    case ROJO: puts("r"); break;
    case VERDE: puts("v"); break;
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
