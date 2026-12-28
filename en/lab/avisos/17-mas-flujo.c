#include <stdio.h>
#include <stdlib.h>

int grade(int x) {
    switch (x) {
    case 10: return 'A';
    case 9:
    case 8: puts("good");
    case 7: return 'C';
    case 6: exit(1);
    case 5: x++;
        break;
    default: return 'F';
    }
    return 0;
}

int finish(int x) {
    while (x > 0) {
        if (x == 3) return 1;
        x--;
    }
}

int always(int x) {
    do {
        x++;
    } while (1);
}

int sw(int x) {
    switch (x) {
    case 1: return 1;
    default: return 2;
    }
}

void nothing(int x) {
    if (x) return;
}

int g(int x) {
    int y;
    if (x)
        y = 2;
    else
        y = 3;
    return y;
}

int h(int x) {
    int y;
    printf("%d\n", x);
    while (x--)
        printf("%d\n", y);
    return 0;
}

int main(void) {
    int a = 0;
    if (a > 1)
        a = 2;
        a = 3;
    for (int i = 0; i < 3; i++)
        a++;
    a--;
    while (a)
        a--;
        puts("x");
    return grade(a) + finish(a) + always(a) + sw(a) + g(a) + h(a);
}
