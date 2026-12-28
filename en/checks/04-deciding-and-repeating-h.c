#include <stdio.h>

int main(void) {
    int day = 2;
    switch (day) {
    case 1:
        printf("Monday\n");
    case 2:
        printf("Tuesday\n");
    case 3:
        printf("Wednesday\n");
    default:
        printf("another day\n");
    }
    return 0;
}
