#include <stdio.h>

int longitud(const char *s) {
    const char *p = s;
    while (*p != '\0')
        p++;
    return p - s;
}

int main(void) {
    char ciudad[] = "Vic";
    printf("%d\n", longitud(ciudad));
    return 0;
}
