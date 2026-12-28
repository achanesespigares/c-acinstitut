#include <stdio.h>
#include <stdlib.h>

int *wrong(void) {
    int v = 3;
    return &v;
}

int main(void) {
    char c = 300;
    int a[3] = {1, 2, 3};
    int *p = a;
    printf("%zu\n", sizeof(p) / sizeof(p[0]));
    printf("%d\n", 1 << 40);
    printf("%d\n", 5 / 0);
    printf("%d\n", abs(2.5));
    char *t = "abc";
    printf(t);
    int k;
    free(&k);
    printf("%d %d\n", c, *wrong());
    return 0;
}
