#include <stdio.h>
#include <stdlib.h>

struct node {
    int value;
    struct node *next;
};

struct node *new_node(int value, struct node *next) {
    struct node *n = malloc(sizeof(struct node));
    if (n == NULL)
        exit(1);
    n->value = value;
    n->next = next;
    return n;
}

int main(void) {
    struct node *a = new_node(1, NULL);
    struct node *b = new_node(2, NULL);
    printf("%zu %td\n", sizeof(struct node), (char *) b - (char *) a);
    free(a);
    free(b);
    return 0;
}
