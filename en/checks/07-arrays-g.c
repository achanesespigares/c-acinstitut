#include <stdio.h>

int main(void) {
    int secret = 42;
    int a[3] = {1, 2, 3};
    a[3] = 0;
    printf("%d %d\n", secret, a[0]);
    printf("End\n");
    return 0;
}
