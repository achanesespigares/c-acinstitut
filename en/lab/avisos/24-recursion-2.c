#include <stdio.h>
#include <string.h>
int rec(int n) {
    char c[2];
    strcpy(c, "hello");
    return rec(n - 1) + c[0];
}
int two(int n) {
    char c[2];
    strcpy(c, "hello");
    return n + c[0];
}
int three(int n) { return three(n) + 1; }
int main(void) { return rec(1) + two(2) + three(3); }
