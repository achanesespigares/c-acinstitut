#include <stdio.h>
#include <string.h>

int main(void) {
    const char *name = "Tony";
    char greeting[32];
    snprintf(greeting, sizeof(greeting), "%s, %s", "Hello", name);
    printf("%s\n", greeting);
    return 0;
}
