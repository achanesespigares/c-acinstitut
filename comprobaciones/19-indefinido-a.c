#include <stdio.h>
#include <limits.h>

int main(void) {
    int x = INT_MAX;
    int y = x + 1;
    printf("%d %d\n", x, y);
    return 0;
}
