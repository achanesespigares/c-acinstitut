#include <stdio.h>

int main(void) {
    const char *s = "Home";
    char stack[16];
    int n = 0;
    for (; *s != '\0'; s++)
        stack[n++] = *s;
    while (n > 0)
        putchar(stack[--n]);
    putchar('\n');
    return 0;
}
