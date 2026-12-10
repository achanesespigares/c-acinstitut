#include <stdio.h>

int main(void) {
    int x = -5;
    unsigned char *b = (unsigned char *) &x;
    printf("%08x\n", (unsigned) x);
    printf("%02x %02x %02x %02x\n", b[0], b[1], b[2], b[3]);
    printf("%d\n", ~5 + 1);
    return 0;
}
