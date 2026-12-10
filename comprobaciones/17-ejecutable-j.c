#include <stdio.h>

int grande[1000000];

int main(void) {
    grande[0] = 1;
    printf("%d\n", grande[0] + grande[999999]);
    return 0;
}
