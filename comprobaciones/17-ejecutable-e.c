#include <stdio.h>

#define MAX(a, b) a > b ? a : b
#define MAX_BIEN(a, b) ((a) > (b) ? (a) : (b))

int main(void) {
    int r = 10 * MAX(2, 3);
    int s = 10 * MAX_BIEN(2, 3);
    printf("%d %d\n", r, s);
    return 0;
}
