#include <stdio.h>
#include <stdbit.h>

int unos(unsigned int x) {
    int n = 0;
    while (x != 0) {
        n = n + (x & 1);
        x = x >> 1;
    }
    return n;
}

int main(void) {
    printf("%d %u\n", unos(0b10110), stdc_count_ones(0b10110u));
    return 0;
}
