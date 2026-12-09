#include <stdio.h>

char pareja(char cierra) {
    if (cierra == ')')
        return '(';
    if (cierra == ']')
        return '[';
    return '{';
}

int equilibrado(const char *s) {
    char pila[16] = "";
    int n = 0;
    for (; *s != '\0'; s++) {
        if (*s == '(' || *s == '[' || *s == '{') {
            if (n == 15)
                return 0;
            pila[n++] = *s;
        } else if (*s == ')' || *s == ']' || *s == '}') {
            if (n == 0 || pila[n - 1] != pareja(*s))
                return 0;
            pila[--n] = '\0';
        }
    }
    return n == 0;
}

int main(void) {
    printf("%d %d %d %d\n", equilibrado("(]"), equilibrado("(("), equilibrado("())"), equilibrado("{a[(b)c]}"));
    return 0;
}
