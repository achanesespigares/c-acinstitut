#include <stdio.h>

int count_words(const char *s) {
    int n = 0;
    for (int i = 0; s[i] != '\0'; i++)
        if (s[i] != ' ' && (i == 0 || s[i - 1] == ' '))
            n++;
    return n;
}

static int failures = 0;

static void check(int ok, const char *what) {
    printf("%s %s\n", ok ? "ok    " : "FAIL  ", what);
    if (!ok)
        failures++;
}

#define CHECK(e) check((e), #e)

int main(void) {
    CHECK(count_words("hello") == 1);
    CHECK(count_words("hello world") == 2);
    CHECK(count_words("") == 0);
    CHECK(count_words("hello  world") == 2);
    CHECK(count_words(" hello ") == 1);
    printf("%d failed\n", failures);
    return failures != 0;
}
