#include <stdio.h>
#include <limits.h>

int add_one(int x) {
    int y = x + 1;
    if (y < x)
        printf("it went over\n");
    return y;
}

int main(void) {
    int r = add_one(INT_MAX);
    printf("%d\n", r);
    return 0;
}
