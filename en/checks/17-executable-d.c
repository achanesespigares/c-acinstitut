#include <stdio.h>

int main(void) {
    FILE *f = fopen("grades.txt", "w");
    if (f == NULL) {
        perror("grades.txt");
        return 1;
    }
    fprintf(f, "Ana %.1f\n", 8.5);
    fprintf(f, "Biel %d\n", 7);
    fclose(f);
    printf("Saved\n");
    return 0;
}
