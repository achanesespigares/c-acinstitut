#include <stdio.h>
#include <errno.h>
#include <string.h>

int main(void) {
    FILE *f = fopen("grades.txt", "r");
    if (f == NULL) {
        int error = errno;
        perror("grades.txt");
        printf("errno %d, ENOENT %d: %s\n", error, ENOENT, strerror(error));
        return 1;
    }
    fclose(f);
    return 0;
}
