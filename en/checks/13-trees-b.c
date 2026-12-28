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

int minimum(const struct tree *a) {
    while (a->left != NULL)
        a = a->left;
    return a->value;
}

int maximum(const struct tree *a) {
    while (a->right != NULL)
        a = a->right;
    return a->value;
}

int count(const struct tree *a) {
    if (a == NULL)
        return 0;
    return 1 + count(a->left) + count(a->right);
}

int main(void) {
    int values[] = {50, 30, 70, 20, 40};
    struct tree *root = NULL;
    for (int i = 0; i < 5; i++)
        root = insert(root, values[i]);
    printf("%d %d %d\n", minimum(root), maximum(root), count(root));
    root = insert(root, 50);
    printf("%d %d\n", root->right->left != NULL ? root->right->left->value : -1, count(root));
    release(root);
    printf("%d\n", (1 << 20) - 1);
    return 0;
}
