#include <stdio.h>
#include <stdlib.h>

void crea(void) {
    FILE *f = fopen("notas.txt", "w");
    if (f == NULL)
        exit(1);
    fprintf(f, "Ana 8.5\nBiel 7\nCarla 9.25\n");
    fclose(f);
}

int main(void) {
    crea();
    FILE *f = fopen("notas.txt", "r");
    if (f == NULL)
        return 1;
    char linea[8];
    int n = 0;
    while (fgets(linea, sizeof linea, f) != NULL) {
        n++;
        printf("%d: [%s]\n", n, linea);
    }
    fclose(f);
    return 0;
}
