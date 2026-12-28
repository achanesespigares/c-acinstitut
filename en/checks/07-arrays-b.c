#include <stdio.h>

int main(void) {
    double prices[] = {1.5, 2.25, 0.8, 3.0};
    printf("%zu %zu\n", sizeof(prices), sizeof(prices) / sizeof(prices[0]));
    return 0;
}
