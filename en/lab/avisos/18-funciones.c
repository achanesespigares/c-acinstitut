#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int compare(const void *a, const void *b) {
    return *(const int *) a - *(const int *) b;
}

int ignore(const void *a, const void *b) {
    (void) a;
    return 0;
}

static int times(void) {
    static int n;
    static int spare;
    return ++n;
}

int global;

void fill(int m[][3], int rows) {
    for (int i = 0; i < rows; i++)
        for (int j = 0; j < 3; j++)
            m[i][j] = i * j;
}

int main(void) {
    int v[] = {3, 1, 2};
    int m[2][3];
    qsort(v, 3, sizeof v[0], compare);
    fill(m, 2);
    char s[10];
    strcpy(s, "hello");
    strcat(s, " world, how are you");
    int (*f)(const void *, const void *) = ignore;
    int x = f(v, v);
    printf("%d %d %d %d\n", v[0], m[1][2], times(), x);
    char *t = strdup(s);
    printf("%s %lu\n", t, strlen(t));
    free(t);
    double d = 3;
    int k = d;
    unsigned char c = 255;
    short sh = -1;
    printf("%d %d %hd %u\n", k, c, sh, (unsigned) global);
    return 0;
}
