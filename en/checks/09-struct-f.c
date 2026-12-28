#include <stdio.h>

struct student {
    char name[12];
    int age;
    double grade;
};

void raise_grade(struct student *p) {
    p.grade = p.grade + 1;
}

int main(void) {
    struct student ana = {"Ana", 17, 8.5};
    raise_grade(&ana);
    printf("%.2f\n", ana.grade);
    return 0;
}
