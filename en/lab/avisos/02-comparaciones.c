#include <stdio.h>
#include <string.h>

int main(void) {
    int x = 3, a = 1, b = 0, c = 2;
    unsigned u = 4;
    char s[] = "hello";
    if (x < u) printf("a\n");
    for (int i = 0; i < strlen(s); i++) printf("%c", s[i]);
    if (x == sizeof(s)) printf("b\n");
    if (a && b || c) printf("c\n");
    if (x & 1 == 0) printf("d\n");
    while (x = 0) printf("e\n");
    if (x);
    x == 5;
    if (!x == 5) printf("f\n");
    if (u < 0) printf("g\n");
    if (s == "hello") printf("h\n");
    return 0;
}
