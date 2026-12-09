#include <stdio.h>

int main(void) {
    int notas[5] = {7, 8, 8, 6, 9};
    int max = notas[0];
    for (int i = 1; i < 5; i++)
        if (notas[i] > max)
            max = notas[i];
    printf("%d\n", max);
    for (int i = 4; i >= 0; i--)
        printf("%d ", notas[i]);
    printf("\n");
    return 0;
}
