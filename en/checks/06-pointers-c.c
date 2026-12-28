#include <stdio.h>

void minmax(int a, int b, int *min, int *max) {
    if (a < b) {
        *min = a;
        *max = b;
    } else {
        *min = b;
        *max = a;
    }
}

int main(void) {
    int mn;
    int mx;
    minmax(9, 4, &mn, &mx);
    printf("%d %d\n", mn, mx);
    return 0;
}
