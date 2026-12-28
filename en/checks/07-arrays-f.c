#include <stdio.h>

int main(void) {
    double d[10];
    printf("%td %td\n", &d[7] - &d[2], (char *) &d[7] - (char *) &d[2]);
    int grades[5] = {7, 8, 8, 6, 9};
    printf("%d\n", 2[grades]);
    return 0;
}
