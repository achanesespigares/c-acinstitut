#include <stdio.h>

int sign(int n) {
    if (n < 0)
        return -1;
    if (n == 0)
        return 0;
    return 1;
}

int main(void) {
    printf("%d %d %d\n", sign(-8), sign(0), sign(3));
    return 0;
}
