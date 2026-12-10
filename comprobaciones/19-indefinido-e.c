#include <stdio.h>
#include <limits.h>

int main(void) {
    printf("%u\n", UINT_MAX + 1u);
    printf("%zu\n", sizeof(long));
    printf("%d\n", -8 >> 1);
    return 0;
}
