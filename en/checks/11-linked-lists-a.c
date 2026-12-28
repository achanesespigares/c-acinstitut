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

int sum(const struct node *p) {
    int s = 0;
    for (; p != NULL; p = p->next)
        s += p->value;
    return s;
}

struct node *find(struct node *p, int x) {
    for (; p != NULL; p = p->next)
        if (p->value == x)
            return p;
    return NULL;
}

int main(void) {
    struct node *list = new_node(10, new_node(20, new_node(30, NULL)));
    struct node *b = find(list, 20);
    printf("%d %d %d\n", sum(list), b != NULL ? b->value : -1, find(list, 99) == NULL);
    return 0;
}
