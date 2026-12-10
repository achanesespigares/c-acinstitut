#include <stdio.h>

int suma_hasta(int n) {
    int s = 0;
    for (int i = 1; i <= n; i++)
        s = s + i;
    return s;
}

int main(void) {
    int t = suma_hasta(3);
    if (t == 6)
        printf("suma correcta\n");
    else
        printf("suma rara\n");
    return 0;
}
