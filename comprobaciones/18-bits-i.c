#include <stdio.h>
#include <stdint.h>
#include <arpa/inet.h>

int es_little_endian(void) {
    unsigned int uno = 1;
    unsigned char *b = (unsigned char *) &uno;
    return b[0] == 1;
}

int main(void) {
    uint32_t n = 258;
    uint32_t red = htonl(n);
    unsigned char *b = (unsigned char *) &red;
    printf("%d\n", es_little_endian());
    printf("%02x %02x %02x %02x\n", b[0], b[1], b[2], b[3]);
    printf("%u\n", ntohl(red));
    return 0;
}
