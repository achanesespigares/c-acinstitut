#include <stdio.h>

int main(void) {
    int i = 10;
    int passes = 0;
    while (i > 0) {
        i /= 2;
        passes++;
        printf("%d ", i);
    }
    printf("· %d passes\n", passes);
    return 0;
}
