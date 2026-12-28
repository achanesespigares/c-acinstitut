#include <stdio.h>

int main(void) {
    int n = 0x12345678;
    unsigned char *b = (unsigned char *) &n;
    for (int i = 0; i < 4; i++)
        printf("%02x ", b[i]);
    printf("\n");
    return 0;
}
