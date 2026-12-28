#include <stdio.h>

int big[1000000];

int main(void) {
    big[0] = 1;
    printf("%d\n", big[0] + big[999999]);
    return 0;
}
