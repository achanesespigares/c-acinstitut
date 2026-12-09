#include <stdio.h>

int main(void) {
    int n = 0;
    if (n != 0 && 10 / n > 2)
        printf("grande\n");
    printf("primera, bien\n");
    if (10 / n > 2 && n != 0)
        printf("grande\n");
    printf("segunda, bien\n");
    return 0;
}
