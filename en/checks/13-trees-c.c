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

void preorder(const struct tree *a) {
    if (a == NULL)
        return;
    printf("%d ", a->value);
    preorder(a->left);
    preorder(a->right);
}

void postorder(const struct tree *a) {
    if (a == NULL)
        return;
    postorder(a->left);
    postorder(a->right);
    printf("%d ", a->value);
}

int main(void) {
    int values[] = {40, 20, 60, 10, 30};
    struct tree *root = NULL;
    for (int i = 0; i < 5; i++)
        root = insert(root, values[i]);
    preorder(root);
    printf("\n");
    postorder(root);
    printf("\n");
    release(root);
    return 0;
}
