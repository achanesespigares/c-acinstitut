#include <stdio.h>
#include <string.h>

int vowels(const char *s) {
    int n = 0;
    for (; *s != '\0'; s++)
        if (*s == 'a' || *s == 'e' || *s == 'i' || *s == 'o' || *s == 'u')
            n++;
    return n;
}

int main(void) {
    printf("%d\n", vowels("education"));
    return 0;
}
