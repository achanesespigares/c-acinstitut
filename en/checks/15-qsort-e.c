#include <stdio.h>
#include <stdlib.h>

int count = 0;

int compare(const void *a, const void *b) {
    count++;
    int x = *(const int *) a;
    int y = *(const int *) b;
    if (x < y)
        return -1;
    if (x > y)
        return 1;
    return 0;
}

int main(void) {
    static int v[1000];
    for (int i = 0; i < 1000; i++)
        v[i] = 2 * i;
    int maximum = 0;
    for (int k = -1; k < 2000; k++) {
        count = 0;
        bsearch(&k, v, 1000, sizeof(int), compare);
        if (count > maximum)
            maximum = count;
    }
    printf("%d\n", maximum);
    return 0;
}
