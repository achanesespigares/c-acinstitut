#include <stdio.h>

int main(void) {
    unsigned int u = 3;
    int i = -5;
    printf("%u %d\n", u + i, (int) (u + i));
    return 0;
}
