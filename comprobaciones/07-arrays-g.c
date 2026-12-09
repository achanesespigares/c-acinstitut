#include <stdio.h>

int main(void) {
    int secreto = 42;
    int a[3] = {1, 2, 3};
    a[3] = 0;
    printf("%d %d\n", secreto, a[0]);
    printf("Fin\n");
    return 0;
}
