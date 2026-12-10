#include <stdio.h>

int main(void) {
    unsigned int n = 32;
    unsigned int x = 1u << n;
    unsigned int y = 1u << (n - 1);
    printf("%u %u\n", x, y);
    return 0;
}
