#include <stdio.h>

struct box {
    char t[4];
};

int main(void) {
    struct box x = {"Sun"}, y;
    y = x;
    x.t[0] = 'C';
    printf("%s %s\n", y.t, x.t);
    return 0;
}
