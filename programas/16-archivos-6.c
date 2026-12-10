#include <stdio.h>

struct nota {
    char nombre[8];
    double valor;
};

int main(void) {
    struct nota notas[2] = {{"Ana", 8.5}, {"Biel", 7}};
    FILE *f = fopen("notas.bin", "wb");
    if (f == NULL)
        return 1;
    fwrite(notas, sizeof(struct nota), 2, f);
    fclose(f);
    struct nota leida;
    f = fopen("notas.bin", "rb");
    if (f == NULL)
        return 1;
    fseek(f, sizeof(struct nota), SEEK_SET);
    fread(&leida, sizeof(struct nota), 1, f);
    fclose(f);
    printf("%s %.1f\n", leida.nombre, leida.valor);
    return 0;
}
