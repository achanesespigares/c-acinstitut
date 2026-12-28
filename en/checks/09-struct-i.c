#include <stdio.h>

struct student {
    char name[12];
    int age;
    double grade;
};

int main(void) {
    struct student a = {"Ana", 17, 8.5};
    struct student b = a;
    b.grade = 10;
    printf("%.2f %.2f\n", a.grade, b.grade);
    return 0;
}
