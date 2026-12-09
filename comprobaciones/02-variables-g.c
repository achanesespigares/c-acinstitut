#include <stdio.h>

int main(void) {
    unsigned int u = 0;
    u = u - 1;
    int i = (int) u;
    unsigned char *b = (unsigned char *) &u;
    printf("%u · %02x %02x %02x %02x · %d\n", u, b[0], b[1], b[2], b[3], i);
    return 0;
}
