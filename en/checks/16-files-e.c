#include <stdio.h>
#include <stdlib.h>

void create(void) {
    FILE *f = fopen("grades.txt", "w");
    if (f == NULL)
        exit(1);
    fprintf(f, "Ana 8.5\nBiel 7\nCarla 9.25\n");
    fclose(f);
}

int main(void) {
    create();
    FILE *source = fopen("grades.txt", "r");
    FILE *copy = fopen("copy.txt", "w");
    if (source == NULL || copy == NULL)
        return 1;
    char line[32];
    while (fgets(line, sizeof line, source) != NULL)
        fputs(line, copy);
    fclose(source);
    fclose(copy);
    return 0;
}
