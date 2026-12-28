#include <stdio.h>

int is_leap(int y) {
    if (y % 200 == 0)
        return 1;
    if (y % 100 == 0)
        return 0;
    return y % 4 == 0;
}

static int failures = 0;

static void check(int ok, const char *what) {
    printf("%s %s\n", ok ? "ok    " : "FAIL  ", what);
    if (!ok)
        failures++;
}

#define CHECK(e) check((e), #e)

int main(void) {
    CHECK(is_leap(2024) == 1);
    CHECK(is_leap(2023) == 0);
    CHECK(is_leap(1900) == 0);
    CHECK(is_leap(2000) == 1);
    CHECK(is_leap(2200) == 0);
    printf("%d failed\n", failures);
    return failures != 0;
}
