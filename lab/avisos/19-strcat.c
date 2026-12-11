#include <string.h>
#include <stdio.h>
int main(void) {
    char s[10];
    strcpy(s, "hola");
    strcat(s, "1234567");
    char t[8];
    strcpy(t, "ab");
    strcat(t, "cdef");
    strcat(t, "ghij");
    char u[6];
    strcat(u, "1234567");
    char w[4];
    strcpy(w, "abcd");
    strcpy(w, "ab");
    printf("%s %s %s %s\n", s, t, u, w);
    return 0;
}
