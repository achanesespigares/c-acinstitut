#include <stdio.h>

int main(void) {
    int t[6] = {-3, -7, -1, -9, -2, -5};
    int max = 0;
    for (int i = 0; i < 6; i++)
        if (t[i] > max)
            max = t[i];
    printf("maximum = %d\n", max);
    return 0;
}
