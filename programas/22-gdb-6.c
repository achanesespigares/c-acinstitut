#include <stdio.h>

int suma(int a, int b) {
    int s = a + b;
    return s;
}

int main(void) {
    char nombre[] = "Ana";
    int n = 258;
    printf("%s %d\n", nombre, suma(n, 1));
    return 0;
}
