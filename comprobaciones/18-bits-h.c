#include <stdio.h>
#include <stdint.h>
#include <string.h>

void partes(float f) {
    uint32_t bits;
    memcpy(&bits, &f, sizeof bits);
    printf("%g: %08X, signo %u, exponente %u, mantisa %06X\n", f, bits,
           bits >> 31, (bits >> 23) & 0xFF, bits & 0x7FFFFF);
}

int main(void) {
    partes(1.0f);
    partes(-2.5f);
    return 0;
}
