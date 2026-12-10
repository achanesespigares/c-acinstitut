#include <stdio.h>

int doble(int x) {
    return 2 * x;
}

int triple(int x) {
    return 3 * x;
}

int main(void) {
    int (*f)(int) = doble;
    printf("%d\n", f(5));
    f = triple;
    printf("%d\n", f(5));
    printf("%d\n", f == triple);
    return 0;
}
