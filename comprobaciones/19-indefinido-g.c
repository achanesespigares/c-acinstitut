#include <stdio.h>
#include <stdbool.h>
#include <limits.h>

bool cabe_la_suma(int a, int b) {
    if (b > 0)
        return a <= INT_MAX - b;
    return a >= INT_MIN - b;
}

int main(void) {
    printf("%d %d %d %d\n", cabe_la_suma(INT_MAX, 1), cabe_la_suma(5, 1),
           cabe_la_suma(INT_MIN, -1), cabe_la_suma(-5, -1));
    return 0;
}
