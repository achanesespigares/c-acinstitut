#include <stdio.h>
#include <stdint.h>
#include <string.h>

void parts(float f) {
    uint32_t bits;
    memcpy(&bits, &f, sizeof bits);
    printf("%g: %08X, sign %u, exponent %u, mantissa %06X\n", f, bits,
           bits >> 31, (bits >> 23) & 0xFF, bits & 0x7FFFFF);
}

int main(void) {
    parts(1.0f);
    parts(-2.5f);
    return 0;
}
