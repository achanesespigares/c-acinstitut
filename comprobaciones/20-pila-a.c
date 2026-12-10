#include <stdio.h>
#include <stdint.h>

void baja(int n, uintptr_t antes) {
    uintptr_t aqui = (uintptr_t) __builtin_frame_address(0);
    if (antes)
        printf("%ju\n", (uintmax_t) (antes - aqui));
    if (n > 0)
        baja(n - 1, aqui);
}

int main(void) {
    baja(3, 0);
    return 0;
}
