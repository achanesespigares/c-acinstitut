#include <stdio.h>
#include <stdint.h>

union numero {
    float f;
    uint32_t u;
};

int main(void) {
    union numero n;
    n.f = 1.0f;
    printf("%u\n", n.u);
    n.u = n.u + 1;
    printf("%.9g\n", n.f);
    return 0;
}
