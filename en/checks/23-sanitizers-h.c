#include <stdio.h>
#include <stdlib.h>
#include <time.h>

int main(void) {
    int n = 1000000;
    int *v = malloc(n * sizeof(int));
    if (v == NULL)
        return 1;
    clock_t t0 = clock();
    long s = 0;
    for (int r = 0; r < 100; r++)
        for (int i = 0; i < n; i++) {
            v[i] = i;
            s = s + v[i];
        }
    double secs = (double) (clock() - t0) / CLOCKS_PER_SEC;
    printf("sum %ld\n", s);
    printf("~ %.3f s\n", secs);
    free(v);
    return 0;
}
