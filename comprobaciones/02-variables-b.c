#include <stdio.h>

int main(void) {
    int x = 7;
    x = x * 2;
    x = x - 3;
    unsigned char *b = (unsigned char *) &x;
    printf("%d · %02x %02x %02x %02x\n", x, b[0], b[1], b[2], b[3]);
    return 0;
}
