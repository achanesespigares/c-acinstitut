#include <stdio.h>

#define SQUARE(x) x * x
#define GOOD_SQUARE(x) ((x) * (x))

int main(void) {
    int a = SQUARE(1 + 2);
    int b = GOOD_SQUARE(1 + 2);
    printf("%d %d\n", a, b);
    return 0;
}
