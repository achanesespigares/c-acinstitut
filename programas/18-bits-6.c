#include <stdio.h>
#include <stdint.h>
#include <string.h>

int main(void) {
    float f = 0.1f;
    uint32_t bits = 0;
    memcpy(&bits, &f, sizeof bits);
    uint32_t signo = bits >> 31;
    uint32_t exponente = (bits >> 23) & 0xFF;
    uint32_t mantisa = bits & 0x7FFFFF;
    printf("%u %u %06X\n", signo, exponente, mantisa);
    return 0;
}
