#include <stdio.h>

int main(void) {
    int n = 1000;
    unsigned char *b = (unsigned char *) &n;
    printf("%02x %02x %02x %02x\n", b[0], b[1], b[2], b[3]);
    return 0;
}
