#include <stdio.h>

int main(void) {
    int a[4] = {5, 10, 15, 20};
    int *p = a + 3;
    printf("%d %d %td\n", *p, *(p - 2), p - a);
    return 0;
}
