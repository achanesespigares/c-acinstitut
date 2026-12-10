#include <stdio.h>

int main(void) {
    FILE *f = fopen("notas.txt", "r");
    char linea[32];
    fgets(linea, sizeof linea, f);
    printf("%s", linea);
    fclose(f);
    return 0;
}
