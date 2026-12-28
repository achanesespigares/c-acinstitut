#include <stdio.h>
#include <limits.h>
#include <stdckdint.h>

int main(void) {
    int r;
    bool wrong = ckd_add(&r, INT_MAX, 1);
    printf("%d %d\n", wrong, r);
    wrong = ckd_add(&r, 5, 1);
    printf("%d %d\n", wrong, r);
    return 0;
}
