#include <stdio.h>
#include <stdlib.h>

void write_file(const char *mode, const char *text) {
    FILE *f = fopen("grades.txt", mode);
    if (f == NULL)
        exit(1);
    fprintf(f, "%s", text);
    fclose(f);
}

int lines(void) {
    FILE *f = fopen("grades.txt", "r");
    if (f == NULL)
        exit(1);
    char line[32];
    int n = 0;
    while (fgets(line, sizeof line, f) != NULL)
        n++;
    fclose(f);
    return n;
}

int main(void) {
    write_file("w", "Ana 8.5\nBiel 7\n");
    write_file("a", "Carla 9.25\n");
    printf("with a: %d lines\n", lines());
    write_file("w", "Carla 9.25\n");
    printf("with w: %d line\n", lines());
    return 0;
}
