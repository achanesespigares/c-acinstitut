#include <stdio.h>
#include <stdint.h>

void descend(int n, uintptr_t before) {
    uintptr_t here = (uintptr_t) __builtin_frame_address(0);
    if (before)
        printf("%ju\n", (uintmax_t) (before - here));
    if (n > 0)
        descend(n - 1, here);
}

int main(void) {
    descend(3, 0);
    return 0;
}
