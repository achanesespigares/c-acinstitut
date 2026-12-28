#include <stdio.h>

void change(int a) {
    a = 10;
}

int main(void) {
    int a = 1;
    change(a);
    printf("%d\n", a);
    return 0;
}
