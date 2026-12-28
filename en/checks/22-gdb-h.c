#include <stdio.h>
#include <stdlib.h>

struct node {
    int value;
    struct node *next;
};

struct node *new_node(int value, struct node *next) {
    struct node *n = malloc(sizeof *n);
    if (n == NULL)
        exit(1);
    n->value = value;
    n->next = next;
    return n;
}

int last(struct node *list) {
    struct node *p = list;
    while (p->next != NULL)
        p = p->next;
    return p->value;
}

int main(void) {
    struct node *a = new_node(10, new_node(20, NULL));
    printf("last: %d\n", last(a));
    struct node *empty = NULL;
    printf("last: %d\n", last(empty));
    return 0;
}
