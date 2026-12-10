#include <stdio.h>

int main(void) {
    unsigned int x = 45;
    printf("%u %u %u\n", x & 0xF, x & ~7u, (x + 7) & ~7u);
    printf("%08b %08b %08b\n", x, x & 0xF, x & ~7u);
    return 0;
}
