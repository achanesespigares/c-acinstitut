#include <stdio.h>

int main(void) {
    int a = 7;
    int b = 8;
    int c = 8;
    double mal = (a + b + c) / 3;
    double bien = (a + b + c) / 3.0;
    printf("%f %f\n", mal, bien);
    return 0;
}
