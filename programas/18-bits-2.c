#include <stdio.h>

int main(void) {
    int x = 5;
    int y = ~x;
    int z = ~x + 1;
    printf("%d %d %d\n", x, y, z);
    return 0;
}
