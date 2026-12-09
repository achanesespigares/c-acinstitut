#include <stdio.h>

int potencia(int b, int e) {
    if (e == 0)
        return 1;
    return b * potencia(b, e - 1);
}

int main(void) {
    printf("%d\n", potencia(2, 10));
    return 0;
}
