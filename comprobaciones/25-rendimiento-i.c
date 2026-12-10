#include <stdio.h>
#include <time.h>

int main(void) {
    struct timespec t;
    printf("%d\n", clock_gettime(CLOCK_MONOTONIC, &t));
    printf("%zu bytes\n", sizeof t);
    return 0;
}
