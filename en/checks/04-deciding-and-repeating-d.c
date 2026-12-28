#include <stdio.h>

int main(void) {
    double grades[] = {6.5, 9.0};
    for (int k = 0; k < 2; k++) {
        double grade = grades[k];
        if (grade >= 9) {
            printf("Excellent\n");
        } else if (grade >= 7) {
            printf("Good\n");
        } else if (grade >= 5) {
            printf("Pass\n");
        } else {
            printf("Fail\n");
        }
    }
    return 0;
}
