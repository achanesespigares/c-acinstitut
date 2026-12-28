#include <stdio.h>

int power(int b, int e) {
    if (e == 0)
        return 1;
    return b * power(b, e - 1);
}

int main(void) {
    printf("%d\n", power(2, 10));
    return 0;
}
