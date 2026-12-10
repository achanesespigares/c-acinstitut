#include <stdio.h>

int main(void) {
    FILE *f = fopen("no-existe.txt", "r");
    printf("%s\n", f == NULL ? "NULL" : "abierto");
    return 0;
}
