#include <stdio.h>

int main(void) {
    unsigned int numbers[] = {1, 6, 8, 64, 96};
    for (int i = 0; i < 5; i++) {
        unsigned int n = numbers[i];
        printf("%u: %s, %s\n", n, (n & 1) ? "odd" : "even",
               (n & (n - 1)) == 0 ? "power of 2" : "not a power of 2");
    }
    return 0;
}
