#include <stdio.h>

int n = 5;

void change(void) {
    int n = 1;
    n = n + 1;
}

void really_change(void) {
    n = 1;
    n = n + 1;
}

int main(void) {
    change();
    printf("%d\n", n);
    really_change();
    printf("%d\n", n);
    return 0;
}
