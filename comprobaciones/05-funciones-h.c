#include <stdio.h>

int sin_final(int n) {
    return sin_final(n + 1) + 1;
}

int main(void) {
    return sin_final(0);
}
