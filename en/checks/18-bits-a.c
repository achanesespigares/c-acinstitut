#include <stdio.h>

int main(void) {
    int b = -1;
    unsigned char *p = (unsigned char *) &b;
    printf("%d %d %d %d\n", p[0], p[1], p[2], p[3]);
    printf("%x %u\n", (unsigned) b, (unsigned) b);
    printf("%b %#b %08b\n", 11u, 11u, 11u);
    return 0;
}
