#include <stdio.h>

int siguiente(void) {
    static int turno = 0;
    int veces = 0;
    turno = turno + 1;
    veces = veces + 1;
    printf("turno %d, veces %d\n", turno, veces);
    return turno;
}

int main(void) {
    siguiente();
    siguiente();
    siguiente();
    return 0;
}
