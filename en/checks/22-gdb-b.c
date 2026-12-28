#include <stdio.h>

int square(int x) {
    int c = x * x;
    return c;
}

int sum_squares(int n) {
    int s = 0;
    for (int i = 1; i <= n; i++)
        s = s + square(i);
    return s;
}

int main(void) {
    printf("%d\n", sum_squares(3));
    return 0;
}
