#include <stdio.h>

int main(void) {
    unsigned char c = 254;
    c = c + 1;
    c = c + 1;
    printf("%d\n", c);
    return 0;
}
