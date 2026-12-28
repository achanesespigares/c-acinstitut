#include <stdio.h>

struct grade {
    char name[8];
    double value;
};

int main(void) {
    struct grade grades[2] = {{"Ana", 8.5}, {"Biel", 7}};
    FILE *f = fopen("grades.bin", "wb");
    if (f == NULL)
        return 1;
    fwrite(grades, sizeof(struct grade), 2, f);
    fclose(f);
    f = fopen("grades.bin", "rb");
    if (f == NULL)
        return 1;
    fseek(f, 0, SEEK_END);
    long size = ftell(f);
    fclose(f);
    printf("%ld bytes, %ld records\n", size, size / (long) sizeof(struct grade));
    return 0;
}
