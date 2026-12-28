#include <stdio.h>
#include <stdlib.h>

struct node {
    int value;
    struct node *next;
};

struct stack {
    struct node *top;
};

void push(struct stack *p, int value) {
    struct node *n = malloc(sizeof(struct node));
    if (n == NULL)
        exit(1);
    n->value = value;
    n->next = p->top;
    p->top = n;
}

int pop(struct stack *p) {
    struct node *n = p->top;
    int value = n->value;
    p->top = n->next;
    free(n);
    return value;
}

int safe_pop(struct stack *p, int *value) {
    if (p->top == NULL)
        return 0;
    *value = pop(p);
    return 1;
}

void clear(struct stack *p) {
    while (p->top != NULL)
        pop(p);
}

int main(void) {
    struct stack p = {NULL};
    int v = -1;
    push(&p, 7);
    int r1 = safe_pop(&p, &v);
    printf("%d %d\n", r1, v);
    int r2 = safe_pop(&p, &v);
    printf("%d %d\n", r2, v);
    push(&p, 1);
    push(&p, 2);
    push(&p, 3);
    clear(&p);
    printf("%d\n", p.top == NULL);
    return 0;
}
