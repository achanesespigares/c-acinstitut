#include <stdio.h>
#include <ctype.h>

int calculate(const char *expr) {
    int stack[8] = {0};
    int n = 0;
    for (const char *s = expr; *s != '\0'; s++) {
        if (isdigit((unsigned char) *s))
            stack[n++] = *s - '0';
        else if (*s == '+' || *s == '*' || *s == '-') {
            int b = stack[--n];
            int a = stack[--n];
            stack[n++] = *s == '+' ? a + b : *s == '*' ? a * b : a - b;
        }
    }
    return stack[0];
}

int main(void) {
    printf("%d %d\n", calculate("3 4 + 2 *"), calculate("5 1 2 + 4 * + 3 -"));
    return 0;
}
