#include <stdio.h>
#include <string.h>

int main(void) {
    char t[10] = "Sun";
    printf("%zu %zu\n", sizeof(t), strlen(t));
    return 0;
}
