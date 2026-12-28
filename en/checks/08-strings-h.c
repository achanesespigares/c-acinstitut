#include <stdio.h>
#include <string.h>

int main(void) {
    const char *a = "Home";
    const char *b = "Home";
    printf("%d %d\n", a == b, strcmp(a, b) == 0);
    printf("%d\n", "Home" == "Home");
    return 0;
}
