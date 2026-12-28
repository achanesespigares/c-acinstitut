#include <stdio.h>

int main(void) {
    unsigned char c = 255;
    c = c + 1;
    printf("%d %zu\n", c, sizeof(int));
    return 0;
}
