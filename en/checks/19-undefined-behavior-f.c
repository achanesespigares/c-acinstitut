#include <stdio.h>

int main(void) {
    int i = 0;
    int k = i++ + i++;
    printf("%d %d\n", i, k);
    return 0;
}
