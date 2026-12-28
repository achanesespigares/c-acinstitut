#include <stdio.h>

struct student {
    char name[12];
    int age;
    double grade;
};

void birthday_copy(struct student a) {
    a.age = a.age + 1;
}

void birthday(struct student *p) {
    p->age = p->age + 1;
}

int main(void) {
    struct student ana = {"Ana", 17, 8.5};
    birthday_copy(ana);
    printf("%d\n", ana.age);
    birthday(&ana);
    printf("%d\n", ana.age);
    return 0;
}
