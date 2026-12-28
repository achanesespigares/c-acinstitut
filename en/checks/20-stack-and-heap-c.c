#include <stdio.h>
#include <string.h>

void greet(const char *name) {
    char copy[8];
    strcpy(copy, name);
    printf("Hello, %s\n", copy);
}

int main(void) {
    greet("Ana");
    return 0;
}
