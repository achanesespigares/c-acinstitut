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

struct queue {
    struct node *first;
    struct node *last;
};

void enqueue(struct queue *c, int value) {
    struct node *n = malloc(sizeof(struct node));
    if (n == NULL)
        exit(1);
    n->value = value;
    n->next = NULL;
    if (c->last == NULL)
        c->first = n;
    else
        c->last->next = n;
    c->last = n;
}

int dequeue(struct queue *c) {
    struct node *n = c->first;
    int value = n->value;
    c->first = n->next;
    if (c->first == NULL)
        c->last = NULL;
    free(n);
    return value;
}

int main(void) {
    struct stack p = {NULL};
    push(&p, 1);
    push(&p, 2);
    printf("%d ", pop(&p));
    push(&p, 3);
    printf("%d ", pop(&p));
    printf("%d\n", pop(&p));
    struct queue c = {NULL, NULL};
    enqueue(&c, 1);
    enqueue(&c, 2);
    printf("%d ", dequeue(&c));
    enqueue(&c, 3);
    printf("%d ", dequeue(&c));
    printf("%d\n", dequeue(&c));
    return 0;
}
