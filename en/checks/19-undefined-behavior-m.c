#include <stdio.h>

void hide(void) {
    int secret = 42;
    printf("hide %d\n", secret);
}

void peek(void) {
    int x;
    printf("peek %d\n", x);
}

int main(void) {
    hide();
    peek();
    return 0;
}
