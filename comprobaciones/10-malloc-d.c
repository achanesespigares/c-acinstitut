#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *p = malloc(sizeof(int));
    free(p);
    p = NULL;
    free(p);
    free(NULL);
    printf("sin problemas\n");
    return 0;
}
