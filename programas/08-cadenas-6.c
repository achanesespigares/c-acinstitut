#include <stdio.h>
#include <string.h>

int main(void) {
    char s[] = "año";
    printf("%s %zu %zu\n", s, strlen(s), sizeof(s));
    return 0;
}
