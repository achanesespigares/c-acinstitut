#include <stdio.h>

int main(void) {
    int edad = 17;
    bool acompanado = true;
    bool mayor = edad >= 18;
    bool puede = mayor || acompanado;
    printf("%d %d %d\n", mayor, puede, !puede);
    return 0;
}
