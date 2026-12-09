#include <stdio.h>

int main(void) {
    int i = 10;
    int vueltas = 0;
    while (i > 0) {
        i /= 2;
        vueltas++;
        printf("%d ", i);
    }
    printf("· %d vueltas\n", vueltas);
    return 0;
}
