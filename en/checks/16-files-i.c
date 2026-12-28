#include <stdio.h>

int main(void) {
    FILE *f = fopen("missing.txt", "r");
    printf("%s\n", f == NULL ? "NULL" : "opened");
    return 0;
}
