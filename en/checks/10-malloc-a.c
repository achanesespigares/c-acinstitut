#include <stdio.h>

struct student {
    char name[12];
    int age;
    double grade;
};

int main(void) {
    printf("%zu %zu\n", 10 * sizeof(double), 10 * sizeof(struct student));
    return 0;
}
