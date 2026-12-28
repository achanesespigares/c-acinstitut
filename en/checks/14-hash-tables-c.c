#include <stdio.h>

int main(void) {
    int n_buckets = 3, growths = 0;
    for (int n = 0; n < 1000; n++)
        if (n == n_buckets) {
            n_buckets = 2 * n_buckets + 1;
            growths++;
        }
    printf("%d %d %.2f\n", growths, n_buckets, 1000.0 / n_buckets);
    printf("%.1f\n", 1000.0 / 7);
    return 0;
}
