#include <stdio.h>
#include <stdlib.h>

int compare(const void *a, const void *b) {
    int x = *(const int *) a;
    int y = *(const int *) b;
    if (x < y)
        return -1;
    if (x > y)
        return 1;
    return 0;
}

int main(void) {
    int v[] = {40, 10, 30, 20};
    int key = 40;
    int *p = bsearch(&key, v, 4, sizeof(int), compare);
    printf("%s\n", p == NULL ? "NULL" : "found");
    return 0;
}
