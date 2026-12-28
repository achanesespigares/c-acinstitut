#include <stdio.h>
#include <string.h>

#define MAX_WORD 64

int letter(const unsigned char *s, size_t i, size_t size) {
    if ((s[i] >= 'a' && s[i] <= 'z') || (s[i] >= 'A' && s[i] <= 'Z'))
        return 1;
    if (s[i] == 0xC3 && i + 1 < size && s[i + 1] >= 0x80 && s[i + 1] <= 0xBF &&
        s[i + 1] != 0x97 && s[i + 1] != 0xB7)
        return 2;
    return 0;
}

size_t next_word(const unsigned char *s, size_t size, size_t *i, char *word) {
    while (*i < size && letter(s, *i, size) == 0)
        (*i)++;
    size_t n = 0;
    int k;
    while (*i < size && (k = letter(s, *i, size)) > 0) {
        if (n + k < MAX_WORD) {
            word[n] = s[*i];
            if (k == 1 && s[*i] <= 'Z')
                word[n] += 'a' - 'A';
            if (k == 2) {
                word[n + 1] = s[*i + 1];
                if (s[*i + 1] <= 0x9E)
                    word[n + 1] += 0x20;
            }
            n += k;
        }
        *i += k;
    }
    word[n] = '\0';
    return n;
}

size_t how_many(const char *s) {
    char word[MAX_WORD];
    size_t i = 0, n = 0;
    while (next_word((const unsigned char *) s, strlen(s), &i, word) > 0)
        n++;
    return n;
}

const char *first_word(const char *s) {
    static char word[MAX_WORD];
    size_t i = 0;
    next_word((const unsigned char *) s, strlen(s), &i, word);
    return word;
}

static int failures = 0;

static void check(int ok, const char *what) {
    printf("%s %s\n", ok ? "ok    " : "FAIL  ", what);
    if (!ok)
        failures++;
}

#define CHECK(e) check((e), #e)

int main(void) {
    CHECK(how_many("En un lugar de la Mancha") == 6);
    CHECK(how_many("") == 0);
    CHECK(how_many("¿¡—!?") == 0);
    CHECK(strcmp(first_word("¡ÉL!"), "él") == 0);
    CHECK(strcmp(first_word("SEÑOR"), "señor") == 0);
    CHECK(strcmp(first_word("PINGÜINO"), "pingüino") == 0);
    CHECK(how_many("well-made") == 2);
    CHECK(how_many("year 1605") == 1);
    CHECK(how_many("3×4") == 0);
    char long_word[71];
    memset(long_word, 'a', 70);
    long_word[70] = '\0';
    CHECK(how_many(long_word) == 1);
    CHECK(strlen(first_word(long_word)) == 63);
    printf("%d failed\n", failures);
    return failures != 0;
}
