#include <stdio.h>

struct punto {
    int x;
    int y;
};

int main(void) {
    struct punto a = {1, 2};
    struct punto b = {1, 2};
    if (a == b)
        printf("iguales\n");
    return 0;
}
