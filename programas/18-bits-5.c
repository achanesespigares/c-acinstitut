#include <stdio.h>

int main(void) {
    unsigned int color = 0xFF8800;
    unsigned int rojo = (color >> 16) & 0xFF;
    unsigned int verde = (color >> 8) & 0xFF;
    unsigned int azul = color & 0xFF;
    unsigned int otro = (azul << 16) | (verde << 8) | rojo;
    printf("%u %u %u %06X\n", rojo, verde, azul, otro);
    return 0;
}
