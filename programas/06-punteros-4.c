#include <stdio.h>

int main(void) {
    int *p = NULL;
    printf("Antes\n");
    printf("%d\n", *p);
    printf("Después\n");
    return 0;
}
