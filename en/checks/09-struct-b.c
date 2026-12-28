#include <stdio.h>

struct point {
    double x;
    double y;
};

// without sqrt: the square of the distance, which compiles without -lm
double distance2(struct point a, struct point b) {
    double dx = a.x - b.x, dy = a.y - b.y;
    return dx * dx + dy * dy;
}

int main(void) {
    struct point o = {0, 0};
    struct point p = {3, 4};
    printf("%g\n", distance2(o, p));
    return 0;
}
