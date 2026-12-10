#include <stdio.h>
#include <stdlib.h>

void escribe(const char *modo, const char *texto) {
    FILE *f = fopen("notas.txt", modo);
    if (f == NULL)
        exit(1);
    fprintf(f, "%s", texto);
    fclose(f);
}

int lineas(void) {
    FILE *f = fopen("notas.txt", "r");
    if (f == NULL)
        exit(1);
    char linea[32];
    int n = 0;
    while (fgets(linea, sizeof linea, f) != NULL)
        n++;
    fclose(f);
    return n;
}

int main(void) {
    escribe("w", "Ana 8.5\nBiel 7\n");
    escribe("a", "Carla 9.25\n");
    printf("con a: %d líneas\n", lineas());
    escribe("w", "Carla 9.25\n");
    printf("con w: %d línea\n", lineas());
    return 0;
}
