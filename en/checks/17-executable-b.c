#include <stdio.h>
#include <stdlib.h>

const int limit = 10;
int total = 7;
int zero;

int twice(int x) {
    return 2 * x;
}

int main(void) {
    int local = 1;
    const char *text = "hello";
    int (*f)(int) = twice;
    int *block = malloc(sizeof(int));
    if (block == NULL)
        return 1;
    *block = f(total + local);
    printf("%d %s %d %d\n", *block, text, limit, zero);
    free(block);
    return 0;
}
