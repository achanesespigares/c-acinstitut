#include <limits.h>
#include <stdio.h>

int main(void) {
    int x = INT_MAX;
    int y = x + 1;
    unsigned n = 32;
    unsigned z = 1u << n;
    printf("%d %u\n", y, z);
    return 0;
}
