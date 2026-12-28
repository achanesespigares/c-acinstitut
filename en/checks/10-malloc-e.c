#include <stdio.h>
#include <stdlib.h>

void greet(const char *name) {
    char *text = malloc(16);
    if (text == NULL)
        return;
    snprintf(text, 16, "Hello, %s", name);
    printf("%s\n", text);
}

int main(void) {
    greet("Ana");
    greet("Biel");
    return 0;
}
