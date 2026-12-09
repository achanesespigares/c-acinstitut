#include <stdio.h>
#include <string.h>

int letras(const char *s) {
    int n = 0;
    for (; *s != '\0'; s++)
        if ((*s & 0xC0) != 0x80)
            n++;
    return n;
}

int main(void) {
    printf("%d %d %zu %zu\n", letras("año"), letras("Mañana, café"), strlen("año"), strlen("Mañana, café"));
    return 0;
}
