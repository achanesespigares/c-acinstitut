#include <stdio.h>

int main(void) {
    int n = 7;
    if (n % 2 == 0)
        printf("par\n");
    else
        printf("impar\n");
    printf("%d\n", -7 % 2);
    return 0;
}
