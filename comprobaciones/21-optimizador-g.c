#include <stdio.h>

int v[1000];

int main(void) {
    for (int i = 0; i < 1000; i++)
        v[i] = i;
    int s = 0;
    for (int i = 0; i < 1000; i++)
        s = s + v[i];
    printf("%d\n", s);
    return 0;
}
