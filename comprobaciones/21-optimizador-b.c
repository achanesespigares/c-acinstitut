#include <stdio.h>

int main(void) {
    volatile int x = 3 * 4;
    int y = x + 1;
    printf("%d\n", y);
    return 0;
}
