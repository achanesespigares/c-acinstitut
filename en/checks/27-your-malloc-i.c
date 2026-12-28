#include <stdio.h>
#include <stddef.h>

struct unit {
    struct unit *next;
    size_t size;
};

int main(void) {
    printf("alignof(max_align_t) = %zu, sizeof(struct unit) = %zu\n", alignof(max_align_t), sizeof(struct unit));
    printf("'s' = %d\n", 's');
    return 0;
}
