#include <stdio.h>
#include <string.h>

#define LARGA 64

int letra(const unsigned char *s, size_t i, size_t tam) {
    if ((s[i] >= 'a' && s[i] <= 'z') || (s[i] >= 'A' && s[i] <= 'Z'))
        return 1;
    if (s[i] == 0xC3 && i + 1 < tam && s[i + 1] >= 0x80 && s[i + 1] <= 0xBF &&
        s[i + 1] != 0x97 && s[i + 1] != 0xB7)
        return 2;
    return 0;
}

size_t palabra(const unsigned char *s, size_t tam, size_t *i, char *pal) {
    while (*i < tam && letra(s, *i, tam) == 0)
        (*i)++;
    size_t n = 0;
    int k;
    while (*i < tam && (k = letra(s, *i, tam)) > 0) {
        if (n + k < LARGA) {
            pal[n] = s[*i];
            if (k == 1 && s[*i] <= 'Z')
                pal[n] += 'a' - 'A';
            if (k == 2) {
                pal[n + 1] = s[*i + 1];
                if (s[*i + 1] <= 0x9E)
                    pal[n + 1] += 0x20;
            }
            n += k;
        }
        *i += k;
    }
    pal[n] = '\0';
    return n;
}

int main(void) {
    const char *s = "¡Él, SEÑOR!";
    char pal[LARGA];
    size_t i = 0;
    while (palabra((const unsigned char *) s, strlen(s), &i, pal) > 0)
        printf("%s\n", pal);
    return 0;
}
