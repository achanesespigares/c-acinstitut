#include <stdio.h>

int main(void) {
    FILE *f = fopen("diario.txt", "w");
    if (f == NULL)
        return 1;
    fprintf(f, "paso 1\n");
    fflush(f);
    fprintf(f, "paso 2\n");
    int *p = NULL;
    *p = 3;
    fclose(f);
    return 0;
}
