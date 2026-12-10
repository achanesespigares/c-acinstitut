#include <stdio.h>
#include <unistd.h>

int main(void) {
    printf("%ld\n", sysconf(_SC_LEVEL1_DCACHE_LINESIZE));
    return 0;
}
