#include <stdio.h>
#include <string.h>
int rec(int n) {
    char c[2];
    strcpy(c, "hola");
    return rec(n - 1) + c[0];
}
int dos(int n) {
    char c[2];
    strcpy(c, "hola");
    return n + c[0];
}
int tres(int n) { return tres(n) + 1; }
int main(void) { return rec(1) + dos(2) + tres(3); }
