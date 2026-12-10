#include <stdio.h>
#include <limits.h>

int main(void) {
    int a = INT_MIN;
    int b = -1;
    int c = a / b;
    printf("%d\n", c);
    return 0;
}
