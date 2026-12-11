#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define N 5

int suma(int v[], int n) {
    int total;
    for (int i = 0; i < n; i++)
        total += v[i];
    return total;
}

double media(int v[], int n) {
    int s = suma(v, n);
    return s / n;
}

int maximo(int a, int b) {
    if (a > b)
        return a;
    else if (b > a)
        return b;
}

int main(void) {
    int v[N];
    int n;
    printf("¿Cuántos? ");
    scanf("%d", &n);
    for (int i = 0; i < n; i++) {
        printf("Número %d: ", i + 1);
        scanf("%d", v[i]);
    }
    char nombre[20];
    printf("Nombre: ");
    scanf("%s", nombre);
    printf("Hola, %s. La media es %d\n", nombre, media(v, n));
    printf("El máximo de los dos primeros: %f\n", maximo(v[0], v[1]));
    for (unsigned i = 0; i < strlen(nombre); i++)
        printf("%c", nombre[i]);
    if (n = 0)
        printf("Ninguno\n");
    int *p = malloc(n * sizeof(int));
    free(p);
    p[0] = 1;
    return 0;
}
