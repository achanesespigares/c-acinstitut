#include <stdio.h>
#include <string.h>

int letters(const char *s) {
    int n = 0;
    for (; *s != '\0'; s++)
        if ((*s & 0xC0) != 0x80)
            n++;
    return n;
}

int main(void) {
    printf("%d %d %zu %zu\n", letters("Zoë"), letters("Piñata, café"), strlen("Zoë"), strlen("Piñata, café"));
    return 0;
}
