#include <stdio.h>

int visitas = 0;
int record = 3;

void visita(void) {
    visitas = visitas + 1;
    if (visitas > record)
        record = visitas;
}

int main(void) {
    visita();
    visita();
    visita();
    visita();
    printf("%d visitas, récord %d\n", visitas, record);
    return 0;
}
