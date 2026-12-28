#include <stdio.h>

bool is_even(int n) {
    return n % 2 == 0;
}

int main(void) {
    printf("%d %d\n", is_even(7), is_even(-4));
    return 0;
}
