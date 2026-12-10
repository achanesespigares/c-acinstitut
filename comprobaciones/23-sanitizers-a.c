#include <stdio.h>

int main(void) {
    int v[3];
    for (int i = 0; i <= 3; i++)
        v[i] = i;
    printf("%d %d %d\n", v[0], v[1], v[2]);
    return 0;
}
