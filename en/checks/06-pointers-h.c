#include <stdio.h>

void point_to(int **pp, int *target) {
    *pp = target;
}

int main(void) {
    int a = 1;
    int b = 2;
    int *p = &a;
    point_to(&p, &b);
    printf("%d\n", *p);
    return 0;
}
