#include <stdio.h>
#include <ctype.h>

int calcula(const char *expr) {
    int pila[8] = {0};
    int n = 0;
    for (const char *s = expr; *s != '\0'; s++) {
        if (isdigit((unsigned char) *s))
            pila[n++] = *s - '0';
        else if (*s == '+' || *s == '*' || *s == '-') {
            int b = pila[--n];
            int a = pila[--n];
            pila[n++] = *s == '+' ? a + b : *s == '*' ? a * b : a - b;
        }
    }
    return pila[0];
}

int main(void) {
    printf("%d %d\n", calcula("3 4 + 2 *"), calcula("5 1 2 + 4 * + 3 -"));
    return 0;
}
