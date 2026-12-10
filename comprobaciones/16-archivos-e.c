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
    FILE *origen = fopen("notas.txt", "r");
    FILE *copia = fopen("copia.txt", "w");
    if (origen == NULL || copia == NULL)
        return 1;
    char linea[32];
    while (fgets(linea, sizeof linea, origen) != NULL)
        fputs(linea, copia);
    fclose(origen);
    fclose(copia);
    return 0;
}
