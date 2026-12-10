#include <stdio.h>

struct nota {
    char nombre[8];
    double valor;
};

int main(void) {
    struct nota notas[2] = {{"Ana", 8.5}, {"Biel", 7}};
    FILE *f = fopen("notas.bin", "wb");
    FILE *t = fopen("notas.txt", "w");
    if (f == NULL || t == NULL)
        return 1;
    fwrite(notas, sizeof(struct nota), 2, f);
    for (int i = 0; i < 2; i++)
        fprintf(t, "%s %.1f\n", notas[i].nombre, notas[i].valor);
    fclose(f);
    fclose(t);
    printf("%zu\n", sizeof(struct nota));
    return 0;
}
