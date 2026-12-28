#include <stdio.h>

enum day { MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY };

int main(void) {
    enum day today = WEDNESDAY;
    printf("%d %zu\n", today, sizeof(enum day));
    return 0;
}
