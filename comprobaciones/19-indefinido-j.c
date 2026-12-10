#include <stdio.h>

int main(void) {
    int vueltas = 0;
    for (int j = 1; j > 0; j = j * 2)
        vueltas = vueltas + 1;
    printf("%d\n", vueltas);
    return 0;
}
