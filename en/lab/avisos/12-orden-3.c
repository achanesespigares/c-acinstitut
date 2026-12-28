#include <stdio.h>
#include <string.h>

int a(int n) {
    int x;
    printf("%d\n", x);
    switch (n) { case 1: n++; case 2: n--; }
    if (n) return 1;
}

int b(int n) {
    int x;
    char c[2];
    strcpy(c, "hello");
    printf("%d\n", x);
    if (n) return 1;
}

int main(void) {
    int x;
    char c[2];
    strcpy(c, "hello");
    printf("%d\n", x);
    switch (x) { case 1: x++; case 2: x--; }
    return a(1) + b(2);
}

int d(int n) {
    int x;
    char c[2];
    strcpy(c, "hello");
    printf("%d\n", x);
    if (n) return 1;
}
