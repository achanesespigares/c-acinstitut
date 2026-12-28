#include <stdio.h>
#include <string.h>

void uppercase(char *s) {
    for (; *s != '\0'; s++)
        if (*s >= 'a' && *s <= 'z')
            *s -= 32;
}

int main(void) {
    char t[] = "home";
    uppercase(t);
    printf("%s\n", t);
    uppercase("home");
    return 0;
}
