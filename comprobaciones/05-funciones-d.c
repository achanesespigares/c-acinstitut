#include <stdio.h>

int signo(int n) {
    if (n < 0)
        return -1;
    if (n == 0)
        return 0;
    return 1;
}

int main(void) {
    printf("%d %d %d\n", signo(-8), signo(0), signo(3));
    return 0;
}
