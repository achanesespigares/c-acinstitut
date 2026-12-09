#include <stdio.h>

int suma(int v[], int n) {
    printf("%zu\n", sizeof(v));
    int s = 0;
    for (int i = 0; i < n; i++)
        s += v[i];
    return s;
}

int main(void) {
    int notas[5] = {7, 8, 8, 6, 9};
    printf("%zu\n", sizeof(notas));
    printf("%d\n", suma(notas, 5));
    return 0;
}
