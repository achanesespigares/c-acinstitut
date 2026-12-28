#include <stdio.h>
#include <string.h>

int main(void) {
    printf("%d %d\n", strcmp("abc", "abd") < 0, strcmp("Zeta", "alpha") < 0);
    return 0;
}
