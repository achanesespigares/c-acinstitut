#include <stdio.h>

int twice(int x) {
    return 2 * x;
}

void apply(int v[], int n, int (*f)(int)) {
    for (int i = 0; i < n; i++)
        v[i] = f(v[i]);
}

int main(void) {
    int v[] = {1, 2, 3};
    apply(v, 3, twice);
    printf("%d %d %d\n", v[0], v[1], v[2]);
    return 0;
}
