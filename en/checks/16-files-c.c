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
    int c, characters = 0, lines = 0;
    while ((c = fgetc(f)) != EOF) {
        characters++;
        if (c == '\n')
            lines++;
    }
    fclose(f);
    printf("%d characters, %d lines\n", characters, lines);
    char byte = (char) 255;
    printf("EOF = %d; (char) 255 == EOF: %d\n", EOF, byte == EOF);
    return 0;
}
