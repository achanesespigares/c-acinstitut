#include <stdio.h>

char partner(char closer) {
    if (closer == ')')
        return '(';
    if (closer == ']')
        return '[';
    return '{';
}

int balanced(const char *s) {
    char stack[16] = "";
    int n = 0;
    for (; *s != '\0'; s++) {
        if (*s == '(' || *s == '[' || *s == '{') {
            if (n == 15)
                return 0;
            stack[n++] = *s;
        } else if (*s == ')' || *s == ']' || *s == '}') {
            if (n == 0 || stack[n - 1] != partner(*s))
                return 0;
            stack[--n] = '\0';
        }
    }
    return n == 0;
}

int main(void) {
    printf("%d %d %d %d\n", balanced("(]"), balanced("(("), balanced("())"), balanced("{a[(b)c]}"));
    return 0;
}
