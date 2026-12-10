#include <stdio.h>

int main(void) {
    int t = 0;
    for (int i = 0; i < 1000; i++)
        t = t + i * i;
    int x = 5;
    printf("%d\n", x);
    return 0;
}
