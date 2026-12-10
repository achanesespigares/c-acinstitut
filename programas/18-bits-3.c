#include <stdio.h>

int main(void) {
    unsigned int x = 3;
    x = x << 1;
    x = x << 3;
    unsigned int y = x >> 2;
    int n = -8;
    int m = n >> 1;
    printf("%u %u %d\n", x, y, m);
    return 0;
}
