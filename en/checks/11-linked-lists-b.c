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

void print(const struct node *p) {
    for (; p != NULL; p = p->next)
        printf("%d ", p->value);
    printf("\n");
}

void release(struct node *p) {
    while (p != NULL) {
        struct node *next = p->next;
        free(p);
        p = next;
    }
}

struct node *add_last(struct node *list, int x) {
    struct node *n = new_node(x, NULL);
    if (list == NULL)
        return n;
    struct node *p = list;
    while (p->next != NULL)
        p = p->next;
    p->next = n;
    return list;
}

int length(const struct node *p) {
    int n = 0;
    for (; p != NULL; p = p->next)
        n++;
    return n;
}

int main(void) {
    struct node *list = NULL;
    list = add_last(list, 10);
    list = add_last(list, 20);
    list = add_last(list, 30);
    print(list);
    print(NULL);
    printf("%d %d\n", length(list), length(NULL));
    release(list);
    return 0;
}
