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
    FILE *f = fopen("grades.txt", "r");
    if (f == NULL)
        return 1;
    char line[8];
    int n = 0;
    while (fgets(line, sizeof line, f) != NULL) {
        n++;
        printf("%d: [%s]\n", n, line);
    }
    fclose(f);
    return 0;
}
