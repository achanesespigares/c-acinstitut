#include <stdio.h>

int main(void) {
    int grades[5] = {7, 8, 8, 6, 9};
    int max = grades[0];
    for (int i = 1; i < 5; i++)
        if (grades[i] > max)
            max = grades[i];
    printf("%d\n", max);
    for (int i = 4; i >= 0; i--)
        printf("%d ", grades[i]);
    printf("\n");
    return 0;
}
