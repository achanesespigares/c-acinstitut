#include <stdio.h>

#define CAP 4

struct queue {
    int data[CAP];
    int start;
    int n;
};

void enqueue(struct queue *c, int value) {
    if (c->n == CAP)
        return;
    c->data[(c->start + c->n) % CAP] = value;
    c->n++;
}

int dequeue(struct queue *c) {
    int value = c->data[c->start];
    c->start = (c->start + 1) % CAP;
    c->n--;
    return value;
}

int main(void) {
    struct queue c = {{0}, 3, 2};
    printf("%d\n", (c.start + c.n) % CAP);
    c.n = 4;
    enqueue(&c, 9);
    printf("%d %d %d %d %d\n", c.n, c.data[0], c.data[1], c.data[2], c.data[3]);
    return 0;
}
