#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define N 5

int sum(int v[], int n) {
    int total;
    for (int i = 0; i < n; i++)
        total += v[i];
    return total;
}

double average(int v[], int n) {
    int s = sum(v, n);
    return s / n;
}

int maximum(int a, int b) {
    if (a > b)
        return a;
    else if (b > a)
        return b;
}

int main(void) {
    int v[N];
    int n;
    printf("How many? ");
    scanf("%d", &n);
    for (int i = 0; i < n; i++) {
        printf("Number %d: ", i + 1);
        scanf("%d", v[i]);
    }
    char name[20];
    printf("Name: ");
    scanf("%s", name);
    printf("Hello, %s. The average is %d\n", name, average(v, n));
    printf("The maximum of the first two: %f\n", maximum(v[0], v[1]));
    for (unsigned i = 0; i < strlen(name); i++)
        printf("%c", name[i]);
    if (n = 0)
        printf("None\n");
    int *p = malloc(n * sizeof(int));
    free(p);
    p[0] = 1;
    return 0;
}
