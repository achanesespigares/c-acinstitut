#include <stdio.h>

struct punto {
    double x;
    double y;
};

// sin sqrt: el cuadrado de la distancia, que se compila sin -lm
double distancia2(struct punto a, struct punto b) {
    double dx = a.x - b.x, dy = a.y - b.y;
    return dx * dx + dy * dy;
}

int main(void) {
    struct punto o = {0, 0};
    struct punto p = {3, 4};
    printf("%g\n", distancia2(o, p));
    return 0;
}
