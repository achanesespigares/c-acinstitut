#include <stdio.h>

int main(void) {
    int s = 0;
    for (int k = 1; k <= 100; k++)
        s += k;
    printf("%d\n", s);
    return 0;
}
