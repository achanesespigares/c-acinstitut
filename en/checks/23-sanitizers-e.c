#include <stdio.h>

int sum_to(int n) {
    int s = 0;
    for (int i = 1; i <= n; i++)
        s = s + i;
    return s;
}

int main(void) {
    int t = sum_to(3);
    if (t == 6)
        printf("correct sum\n");
    else
        printf("strange sum\n");
    return 0;
}
