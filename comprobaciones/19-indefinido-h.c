#include <stdio.h>
#include <limits.h>
#include <stdckdint.h>

int main(void) {
    int r;
    bool mal = ckd_add(&r, INT_MAX, 1);
    printf("%d %d\n", mal, r);
    mal = ckd_add(&r, 5, 1);
    printf("%d %d\n", mal, r);
    return 0;
}
