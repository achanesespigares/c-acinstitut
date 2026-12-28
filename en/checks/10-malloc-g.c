#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *p = malloc(sizeof(int));
    if (p == NULL)
        return 1;
    *p = 42;
    free(p);
    p = NULL;
    printf("%d\n", *p);
    return 0;
}
