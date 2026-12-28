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

// Erase a value: returns the tree (the root may change)
struct tree *erase(struct tree *a, int x) {
    if (a == NULL)
        return NULL;
    if (x < a->value)
        a->left = erase(a->left, x);
    else if (x > a->value)
        a->right = erase(a->right, x);
    else if (a->left == NULL || a->right == NULL) {
        // no children or one: the child (or NULL) takes its place
        struct tree *child = a->left != NULL ? a->left : a->right;
        free(a);
        return child;
    } else {
        // two children: the minimum on the right takes its place
        struct tree *m = a->right;
        while (m->left != NULL)
            m = m->left;
        a->value = m->value;
        a->right = erase(a->right, m->value);
    }
    return a;
}

int main(void) {
    int values[] = {50, 30, 70, 20, 40};
    struct tree *root = NULL;
    for (int i = 0; i < 5; i++)
        root = insert(root, values[i]);
    root = erase(root, 30);
    in_order(root);
    printf("\n%d %d\n", root->left->value, root->left->left->value);
    root = erase(root, 50);
    in_order(root);
    printf("\n%d\n", root->value);
    release(root);
    return 0;
}
