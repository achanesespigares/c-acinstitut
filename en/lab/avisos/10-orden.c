#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int g(int n) {
    int x;
    printf("%d\n", x);
    switch (n) {
    case 1:
        n++;
    case 2:
        n--;
    }
    if (n > 0)
        return 1;
}

int *wrong(void) {
    int v = 3;
    char c[4];
    strcpy(c, "Barcelona");
    int *p = malloc(4);
    free(p);
    *p = 1;
    int k;
    free(&k);
    return &v;
}

int main(void) {
    unsigned u = 1;
    int w = 2;
    if (w < u) return 1;
    return g(1) + *wrong();
}
