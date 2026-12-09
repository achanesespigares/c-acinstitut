#include <stdio.h>

int main(void) {
    int x = 5;
    x += 5;
    x++;
    int i = x++;
    int j = ++x;
    printf("%d %d %d\n", x, i, j);
    return 0;
}
