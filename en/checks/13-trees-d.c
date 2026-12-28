#include <stdio.h>
#include <stdlib.h>

struct tree {
    int value;
    struct tree *left;
    struct tree *right;
};

struct tree *insert(struct tree *a, int value) {
    if (a == NULL) {
        struct tree *n = malloc(sizeof(struct tree));
        if (n == NULL)
            exit(1);
        n->value = value;
        n->left = NULL;
        n->right = NULL;
        return n;
    }
    if (value < a->value)
        a->left = insert(a->left, value);
    else
        a->right = insert(a->right, value);
    return a;
}

void release(struct tree *a) {
    if (a == NULL)
        return;
    release(a->left);
    release(a->right);
    free(a);
}

int contains(const struct tree *a, int x) {
    while (a != NULL && a->value != x)
        a = x < a->value ? a->left : a->right;
    return a != NULL;
}

int main(void) {
    struct tree *root = insert(insert(NULL, 50), 30);
    printf("%d %d\n", contains(root, 30), contains(root, 40));
    release(root);
    return 0;
}
