#include <stdio.h>

struct uno {
    char a;
    int b;
    char c;
};

struct dos {
    char a;
    char c;
    int b;
};

int main(void) {
    printf("%zu %zu\n", sizeof(struct uno), sizeof(struct dos));
    return 0;
}
