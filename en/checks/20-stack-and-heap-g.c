#include <stdio.h>
#include <string.h>

void greet(const char *name) {
    char copy[8];
    strcpy(copy, name);
    printf("Hello, %s\n", copy);
}

int main(int argc, char *argv[]) {
    greet(argc > 1 ? argv[1] : "Ana");
    return 0;
}
