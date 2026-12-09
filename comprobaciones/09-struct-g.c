#include <stdio.h>
#include <stddef.h>

struct desordenada {
    char inicial;
    double nota;
    char grupo;
};

int main(void) {
    struct desordenada v[2];
    printf("%zu %zu %zu\n", offsetof(struct desordenada, inicial), offsetof(struct desordenada, nota), offsetof(struct desordenada, grupo));
    printf("%zu %td %td\n", sizeof(struct desordenada), (char *) &v[1] - (char *) v, (char *) &v[1].nota - (char *) v);
    return 0;
}
