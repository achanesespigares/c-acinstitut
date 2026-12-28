#include <stdio.h>

struct one {
    char a;
    int b;
    char c;
};

struct two {
    char a;
    char c;
    int b;
};

int main(void) {
    printf("%zu %zu\n", sizeof(struct one), sizeof(struct two));
    return 0;
}
