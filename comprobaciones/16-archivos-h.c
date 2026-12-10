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
    f = fopen("notas.bin", "rb");
    if (f == NULL)
        return 1;
    fseek(f, 0, SEEK_END);
    long tam = ftell(f);
    fclose(f);
    printf("%ld bytes, %ld registros\n", tam, tam / (long) sizeof(struct nota));
    return 0;
}
