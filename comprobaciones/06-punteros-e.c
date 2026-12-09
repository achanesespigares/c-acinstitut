#include <stdio.h>

int main(void) {
    int x = 1;
    int *p = &x;
    int *q = &x;
    *p = 5;
    printf("%d\n", *q);
    return 0;
}
