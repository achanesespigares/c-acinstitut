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
    int c, caracteres = 0, lineas = 0;
    while ((c = fgetc(f)) != EOF) {
        caracteres++;
        if (c == '\n')
            lineas++;
    }
    fclose(f);
    printf("%d caracteres, %d líneas\n", caracteres, lineas);
    char byte = (char) 255;
    printf("EOF = %d; (char) 255 == EOF: %d\n", EOF, byte == EOF);
    return 0;
}
