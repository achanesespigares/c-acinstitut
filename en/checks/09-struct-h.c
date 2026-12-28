#include <stdio.h>
#include <string.h>

struct untidy {
    char initial;
    double grade;
    char group;
};

int main(void) {
    struct untidy d1, d2;
    memset(&d1, 0, sizeof d1);
    memset(&d2, 0xff, sizeof d2);
    d1.initial = d2.initial = 'A';
    d1.grade = d2.grade = 8.5;
    d1.group = d2.group = 'B';
    int fields = d1.initial == d2.initial && d1.grade == d2.grade && d1.group == d2.group;
    printf("%d %d\n", fields, memcmp(&d1, &d2, sizeof d1) != 0);
    return 0;
}
