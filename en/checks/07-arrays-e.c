#include <stdio.h>

int main(void) {
    int a[5] = {1, 2};
    int b[5] = {0};
    for (int i = 0; i < 5; i++)
        printf("%d %d · ", a[i], b[i]);
    printf("\n");
    return 0;
}
