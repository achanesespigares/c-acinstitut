#include <stdio.h>

void duplica(int x) {
    x = x * 2;
}

int main(void) {
    int n = 5;
    duplica(n);
    printf("%d\n", n);
    return 0;
}
