#include <stdio.h>

#define SQUARE(x) x * x

int visits = 0;

void visit(void) {
    visits = visits + 1;
}

int main(void) {
    visit();
    visit();
    printf("%d %d\n", SQUARE(1 + 2), visits);
    return 0;
}
