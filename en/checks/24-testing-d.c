#include <stdio.h>
#include <stdlib.h>

int contains(const int *v, int n, int x) {
    for (int i = 0; i < n; i++)
        if (v[i] == x)
            return 1;
    return 0;
}

static int failures = 0;

static void check(int ok, const char *what) {
    printf("%s %s\n", ok ? "ok    " : "FAIL  ", what);
    if (!ok)
        failures++;
}

#define CHECK(e) check((e), #e)

int main(void) {
    int *v = malloc(3 * sizeof(int));
    if (v == NULL)
        return 1;
    v[0] = 10;
    v[1] = 20;
    v[2] = 30;
    CHECK(contains(v, 3, 20) == 1);
    CHECK(contains(v, 3, 99) == 0);
    free(v);
    printf("%d failed\n", failures);
    return failures != 0;
}
