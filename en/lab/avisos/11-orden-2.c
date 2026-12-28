#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int f1(void) { return 1; }
static int v1;
static int f2(void) { return 2; }
static int v2 = 3;

int main(void) {
    char buf[8];
    char c[4];
    int *p = malloc(4);
    free(p);
    snprintf(buf, sizeof(buf), "%s", "Barcelona");
    strcpy(c, "Barcelona");
    int x;
    printf("%d %d\n", x, *p);
    return 0;
}

int another(int n) {
    int y;
    if (n) return y;
}
