#include <stdio.h>

int main(void) {
    int passes = 0;
    for (int j = 1; j > 0; j = j * 2)
        passes = passes + 1;
    printf("%d\n", passes);
    return 0;
}
