#include <stdio.h>

struct desordenada {
    char inicial;
    double nota;
    char grupo;
};

struct ordenada {
    double nota;
    char inicial;
    char grupo;
};

int main(void) {
    struct desordenada d = {'A', 8.5, 'B'};
    struct ordenada o = {8.5, 'A', 'B'};
    printf("%zu %zu\n", sizeof(d), sizeof(o));
    return 0;
}
