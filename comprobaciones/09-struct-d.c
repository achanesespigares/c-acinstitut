#include <stdio.h>

struct caja {
    char t[4];
};

int main(void) {
    struct caja x = {"Sol"}, y;
    y = x;
    x.t[0] = 'C';
    printf("%s %s\n", y.t, x.t);
    return 0;
}
