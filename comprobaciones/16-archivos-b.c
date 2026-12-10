#include <stdio.h>
#include <errno.h>
#include <string.h>

int main(void) {
    FILE *f = fopen("notas.txt", "r");
    if (f == NULL) {
        int error = errno;
        perror("notas.txt");
        printf("errno %d, ENOENT %d: %s\n", error, ENOENT, strerror(error));
        return 1;
    }
    fclose(f);
    return 0;
}
