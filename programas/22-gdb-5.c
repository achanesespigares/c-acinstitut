#include <stdio.h>

int notas[3];
int total;

void borra(int n) {
    for (int i = 0; i <= n; i++)
        notas[i] = 0;
}

int main(void) {
    total = 25;
    borra(3);
    printf("total = %d\n", total);
    return 0;
}
