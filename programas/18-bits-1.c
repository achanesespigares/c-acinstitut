#include <stdio.h>

int main(void) {
    for (unsigned int i = 0; i < 6; i++)
        printf("%u = %03b\n", i, i);
    return 0;
}
