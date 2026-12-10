#include <stdio.h>

int main(void) {
    FILE *f = fopen("notas.txt", "r");
    if (f == NULL) {
        perror("notas.txt");
        return 1;
    }
    char linea[32];
    int n = 0;
    while (fgets(linea, sizeof linea, f) != NULL) {
        n++;
        printf("%d: %s", n, linea);
    }
    fclose(f);
    return 0;
}
