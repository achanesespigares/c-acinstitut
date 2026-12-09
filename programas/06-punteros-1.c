#include <stdio.h>

int main(void) {
    int edad = 17;
    int *p = &edad;
    printf("%d\n", *p);
    *p = 18;
    printf("%d\n", edad);
    return 0;
}
