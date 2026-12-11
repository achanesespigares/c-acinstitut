#include <stdio.h>
int rec(int n) {
    int y;
    printf("%d\n", n);
    switch (n) { case 1: n++; case 2: n--; }
    return rec(n - 1) + y;
}
int other(int n) {
    int z;
    if (n) return z;
}
int main(void) { return rec(1) + other(2); }
