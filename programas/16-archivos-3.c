#include <stdio.h>

int main(void) {
    FILE *f = fopen("notas.txt", "r");
    if (f == NULL) {
        perror("notas.txt");
        return 1;
    }
    char nombre[16];
    double nota, suma = 0;
    int n = 0;
    while (fscanf(f, "%15s %lf", nombre, &nota) == 2) {
        suma += nota;
        n++;
    }
    fclose(f);
    printf("%d notas, media %.2f\n", n, suma / n);
    return 0;
}
