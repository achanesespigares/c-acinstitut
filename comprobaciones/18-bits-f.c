#include <stdio.h>

int main(void) {
    unsigned int x = 0b1010;
    x = x ^ (1u << 2);
    printf("%04b %u\n", x, x);
    x = x ^ (1u << 2);
    printf("%04b %u\n", x, x);
    return 0;
}
