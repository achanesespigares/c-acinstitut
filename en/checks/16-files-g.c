#include <stdio.h>

struct grade {
    char name[8];
    double value;
};

int main(void) {
    struct grade grades[2] = {{"Ana", 8.5}, {"Biel", 7}};
    FILE *f = fopen("grades.bin", "wb");
    FILE *t = fopen("grades.txt", "w");
    if (f == NULL || t == NULL)
        return 1;
    fwrite(grades, sizeof(struct grade), 2, f);
    for (int i = 0; i < 2; i++)
        fprintf(t, "%s %.1f\n", grades[i].name, grades[i].value);
    fclose(f);
    fclose(t);
    printf("%zu\n", sizeof(struct grade));
    return 0;
}
