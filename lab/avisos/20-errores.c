#include <stdio.h>
#include <string.h>
#include <stdlib.h>
struct p { int x; };
int rec(int n) {
    int y;
    printf("%d\n", n);
    return rec(n - 1) + y;
}
int rec2(int n) {
    if (n) return 1;
    return rec2(n);
}
void inf(void) { inf(); }
int main(void) {
    int i = 0, a[3] = {0}, cuenta = 0, total = 0;
    i = i++;
    a[i] = i++;
    int k = i++ + i++;
    k = i + i++;
    char s[4] = "Hola";
    char t[3] = "Hola";
    struct p v, *q = &v;
    q.x = 3;
    if (a[0] = 2) puts("a");
    if (v.x = 1) puts("b");
    prinft("hola\n");
    Strlen("a");
    malocc(3);
    cuneta = 3;
    putz("x");
    printf("%d %d %d %d %d %s %s\n", i, k, cuenta, total, rec(3), s, t);
    return 0;
}
