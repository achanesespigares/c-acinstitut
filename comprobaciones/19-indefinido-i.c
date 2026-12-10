#include <stdio.h>

unsigned int bit(unsigned int n) {
    return n < 32 ? 1u << n : 0;
}

int main(void) {
    printf("%u %u %u\n", bit(0), bit(31), bit(32));
    return 0;
}
