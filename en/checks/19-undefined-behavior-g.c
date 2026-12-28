#include <stdio.h>
#include <stdbool.h>
#include <limits.h>

bool sum_fits(int a, int b) {
    if (b > 0)
        return a <= INT_MAX - b;
    return a >= INT_MIN - b;
}

int main(void) {
    printf("%d %d %d %d\n", sum_fits(INT_MAX, 1), sum_fits(5, 1),
           sum_fits(INT_MIN, -1), sum_fits(-5, -1));
    return 0;
}
