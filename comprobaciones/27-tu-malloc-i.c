#include <stdio.h>
#include <stddef.h>

struct unidad {
    struct unidad *sig;
    size_t tam;
};

int main(void) {
    printf("alignof(max_align_t) = %zu, sizeof(struct unidad) = %zu\n", alignof(max_align_t), sizeof(struct unidad));
    printf("'s' = %d\n", 's');
    return 0;
}
