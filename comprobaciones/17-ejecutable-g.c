int a = 1;
int b;
const int c = 2;
static int d = 3;
int otra(void);

int f(void) {
    return a + b + c + d + otra();
}

int otra(void) {
    return 0;
}

int main(void) {
    return f();
}
