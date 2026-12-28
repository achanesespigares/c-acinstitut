#include <stdio.h>

int no_end(int n) {
    return no_end(n + 1) + 1;
}

int main(void) {
    return no_end(0);
}
