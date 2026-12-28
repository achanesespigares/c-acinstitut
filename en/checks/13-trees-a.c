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

void in_order(const struct tree *a) {
    if (a == NULL)
        return;
    in_order(a->left);
    printf("%d ", a->value);
    in_order(a->right);
}

int height(const struct tree *a) {
    if (a == NULL)
        return 0;
    int i = height(a->left), d = height(a->right);
    return 1 + (i > d ? i : d);
}

int main(void) {
    int values[] = {8, 3, 10, 1, 6, 14, 4};
    struct tree *root = NULL;
    for (int i = 0; i < 7; i++)
        root = insert(root, values[i]);
    in_order(root);
    printf("\n%d %d %d %d\n", height(root), root->left->right->left->value, root->right->right->value, root->left->left->value);
    release(root);
    return 0;
}
