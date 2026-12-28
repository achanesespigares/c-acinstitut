#include <limits.h>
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

int is_search_tree(const struct tree *a, long min, long max) {
    if (a == NULL)
        return 1;
    if (a->value < min || a->value > max)
        return 0;
    return is_search_tree(a->left, min, a->value - 1L) && is_search_tree(a->right, a->value, max);
}

int main(void) {
    int values[] = {50, 30, 70, 20, 40};
    struct tree *root = NULL;
    for (int i = 0; i < 5; i++)
        root = insert(root, values[i]);
    printf("%d\n", is_search_tree(root, INT_MIN, INT_MAX));
    root->left->right->value = 60;
    int with_children = root->left->value < root->value && root->left->right->value > root->left->value;
    printf("%d %d\n", with_children, is_search_tree(root, INT_MIN, INT_MAX));
    root->value = INT_MIN;
    root->left->value = 5;
    printf("%d\n", is_search_tree(root, INT_MIN, INT_MAX));
    release(root);
    return 0;
}
