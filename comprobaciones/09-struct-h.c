#include <stdio.h>
#include <string.h>

struct desordenada {
    char inicial;
    double nota;
    char grupo;
};

int main(void) {
    struct desordenada d1, d2;
    memset(&d1, 0, sizeof d1);
    memset(&d2, 0xff, sizeof d2);
    d1.inicial = d2.inicial = 'A';
    d1.nota = d2.nota = 8.5;
    d1.grupo = d2.grupo = 'B';
    int campos = d1.inicial == d2.inicial && d1.nota == d2.nota && d1.grupo == d2.grupo;
    printf("%d %d\n", campos, memcmp(&d1, &d2, sizeof d1) != 0);
    return 0;
}
