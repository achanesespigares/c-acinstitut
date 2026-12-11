#include <stdio.h>
struct s { int a; double b; };
int main(void) {
    struct s v = {1, 2.0};
    struct s *p = &v;
    int arr[2] = {0};
    printf("%f %d %s %d %s %s\n", v.a, p->b, v.a + 1, -v.b, &arr[0], (char) 65);
    printf("%d %d\n", arr[0] + 1.0, *p);
    return 0;
}
