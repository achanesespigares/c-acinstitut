#include <stdio.h>

int main(void) {
    int grades[4] = {7, 8, 9, 9};
    int sum = 0;
    for (int i = 0; i < 4; i++)
        sum = sum + grades[i];
    double average = sum / 4;
    printf("average = %.2f\n", average);
    return 0;
}
