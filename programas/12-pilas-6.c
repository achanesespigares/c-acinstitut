#include <stdio.h>
#include <ctype.h>

int main(void) {
    const char *expr = "3 4 + 2 *";
    int pila[8] = {0};
    int n = 0;
    for (const char *s = expr; *s != '\0'; s++) {
        if (isdigit((unsigned char) *s))
            pila[n++] = *s - '0';
        else if (*s == '+' || *s == '*') {
            int b = pila[--n];
            int a = pila[--n];
            pila[n++] = *s == '+' ? a + b : a * b;
        }
    }
    printf("%d\n", pila[0]);
    return 0;
}
