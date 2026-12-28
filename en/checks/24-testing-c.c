#include <assert.h>
#include <stdio.h>

int main(void) {
    int c = 0;
    assert(++c == 1);
    printf("c = %d\n", c);
    return 0;
}
