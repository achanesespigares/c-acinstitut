#include <stdio.h>
#include <stddef.h>

struct untidy {
    char initial;
    double grade;
    char group;
};

int main(void) {
    struct untidy v[2];
    printf("%zu %zu %zu\n", offsetof(struct untidy, initial), offsetof(struct untidy, grade), offsetof(struct untidy, group));
    printf("%zu %td %td\n", sizeof(struct untidy), (char *) &v[1] - (char *) v, (char *) &v[1].grade - (char *) v);
    return 0;
}
