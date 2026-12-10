#include <stdio.h>

int suma_hasta(int n) {
    int s = 0;
    for (int i = 1; i <= n; i++)
        s = s + i;
    return s;
}

int main(void) {
    printf("%d\n", suma_hasta(100));
    return 0;
}
