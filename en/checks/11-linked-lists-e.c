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

void erase(struct node **p, int x) {
    while (*p != NULL && (*p)->value != x)
        p = &(*p)->next;
    if (*p != NULL) {
        struct node *b = *p;
        *p = b->next;
        free(b);
    }
}

int has_cycle(const struct node *p) {
    const struct node *slow = p, *fast = p;
    while (fast != NULL && fast->next != NULL) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast)
            return 1;
    }
    return 0;
}

int main(void) {
    struct node *list = new_node(10, new_node(20, new_node(30, new_node(40, NULL))));
    erase(&list, 10);
    erase(&list, 30);
    erase(&list, 99);
    print(list);
    printf("%d\n", has_cycle(list));
    list->next->next = list;
    printf("%d\n", has_cycle(list));
    list->next->next = NULL;
    release(list);
    return 0;
}
