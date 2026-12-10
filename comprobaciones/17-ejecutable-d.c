#include <stdio.h>

int main(void) {
    FILE *f = fopen("notas.txt", "w");
    if (f == NULL) {
        perror("notas.txt");
        return 1;
    }
    fprintf(f, "Ana %.1f\n", 8.5);
    fprintf(f, "Biel %d\n", 7);
    fclose(f);
    printf("Guardado\n");
    return 0;
}
