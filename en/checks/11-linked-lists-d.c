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

// the bad loop only runs with an argument (./asan wrong): without AddressSanitizer, what happens
// depends on what glibc writes in the freed node, and it can't be checked
int main(int argc, char *argv[]) {
    (void) argv;
    struct node *list = new_node(10, new_node(20, NULL));
    if (argc > 1)
        for (struct node *p = list; p != NULL; p = p->next)
            free(p);
    printf("freed\n");
    return 0;
}
