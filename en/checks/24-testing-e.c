#include <stdio.h>
#include <stdlib.h>

int midpoint(int a, int b) {
    return a + (b - a) / 2;
}

static int failures = 0;

static void check(int ok, const char *what) {
    printf("%s %s\n", ok ? "ok    " : "FAIL  ", what);
    if (!ok)
        failures++;
}

#define CHECK(e) check((e), #e)

int main(void) {
    CHECK(midpoint(2, 8) == 5);
    CHECK(midpoint(-4, 4) == 0);
    srand(1);
    int bad = 0;
    for (int k = 0; k < 1000; k++) {
        int a = rand(), b = rand();
        int m = midpoint(a, b);
        int low = a < b ? a : b, high = a < b ? b : a;
        if (m < low || m > high)
            bad++;
    }
    CHECK(bad == 0);
    printf("%d of 1000 random ones wrong\n", bad);
    printf("%d failed\n", failures);
    return failures != 0;
}
