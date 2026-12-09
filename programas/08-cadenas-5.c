#include <stdio.h>

int main(void) {
    char buf[8];
    int n = snprintf(buf, sizeof(buf), "%s", "Barcelona");
    if (n >= (int) sizeof(buf))
        printf("Recortado: %s (hacían falta %d)\n", buf, n + 1);
    return 0;
}
