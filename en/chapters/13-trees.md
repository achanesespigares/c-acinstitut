---
title: Binary trees
subtitle: Two arrows per node
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

In the game of guessing a number from 1 to 100, a good player doesn't say “is it 1? is it 2?”. They say “is it greater than 50?”. With each answer they rule out half of the numbers left, and in seven questions at most they have it.

The questions form a path that forks: if it is greater, one way; if it is less, the other. Each question leads to two more.

## The question

Searching a linked list means going through it: with a million nodes, up to a million jumps. Can the data be linked in such a way that each step rules out half, as in the game?

## The idea

A **binary tree** is a structure of nodes in which each node has two arrows: to its **left** child and to its **right** child. The first node is the **root**, and the nodes without children are the **leaves**.

```c
struct tree {
    int value;
    struct tree *left;
    struct tree *right;
};
```

In a **binary search tree**, everything that hangs to the left of a node is less than it, and everything that hangs to the right is greater than or equal to it. So, when you search, each node asks the question from the game: less or greater?

## Building it

### 1 · Planting a tree

All the programs in the chapter start the same way: the `struct`, the function that inserts and the one that frees. Both functions are **recursive**, like the factorial in chapter 5: they call themselves, with one child each time.

:::{tip} Predict
50, 30, 70, 20 and 40 are inserted, in that order. Where does the 40 end up? What does line 40 print?
:::

```c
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

int main(void) {
    int values[] = {50, 30, 70, 20, 40};
    struct tree *root = NULL;
    for (int i = 0; i < 5; i++)
        root = insert(root, values[i]);
    printf("%d %d %d\n", root->value, root->left->value, root->right->value);
    release(root);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/13-arboles-1.json","config":{"etiqueta":"inserting","idea":"To insert, you go down from the root: to the left if the value is less, to the right if not, until you find a gap.","titulo":"Five values, one tree"}}
```

The 50 arrives at an empty tree and becomes the root. The 30 is less than 50: it goes down to the left, finds `NULL` and stays there. The 70 goes to the right. The 20: less than 50, less than 30, to the left of the 30. The 40: less than 50 but greater than 30, to the right of the 30. Line 40 prints `50 30 70`: the root and its two children.

Look at the stack in the viewer while the 40 is being inserted: there are three frames of `insert` one on top of another, one per level of the tree. The one on top gets `NULL`, creates the node and returns it. On the way back, each frame below stores what the one above returns in its `left` or its `right` (lines 21 and 23) and returns its own node. Only the `right` of the 30 really changes; the others store the arrow they already had.

Each node takes up 24 bytes: the `int`, 4 of padding and two pointers. On the heap, each one has its two arrows, or `NULL` if it doesn't have that child.

`release` has to free the children **before** the parent: if it freed the parent first, it could no longer read its `left` and `right`. That is why the `free` goes at the end, on line 32.

### 2 · Searching by ruling out half

:::{tip} Predict
The tree has 7 nodes. How many does `find` look at to find the 60? And to know that the 65 isn't there?
:::

```c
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

int find(const struct tree *a, int x) {
    int steps = 0;
    while (a != NULL) {
        steps++;
        if (x == a->value)
            return steps;
        a = x < a->value ? a->left : a->right;
    }
    return 0;
}

int main(void) {
    int values[] = {50, 30, 70, 20, 40, 60, 80};
    struct tree *root = NULL;
    for (int i = 0; i < 7; i++)
        root = insert(root, values[i]);
    printf("60: %d steps\n", find(root, 60));
    printf("65: %d steps\n", find(root, 65));
    release(root);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/13-arboles-2.json","config":{"etiqueta":"searching","idea":"Each node leaves out the half of the tree that can't have the value you're looking for. The search goes down a single path.","titulo":"Seven nodes, three questions"}}
```

For the 60, `a` starts at the root, the 50: 60 is greater, to the right. The 70: 60 is less, to the left. The 60: found, in 3 steps. For the 65 it looks at the same three nodes and, since 65 is greater than 60, it goes on to the right of the 60, which is `NULL`. It isn't there: line 52 prints `0 steps`, because `find` returns 0 when it doesn't find it.

A search goes down a single path, from the root to a leaf at most. In a tree as **balanced** as this one, with every level full, each level doubles the nodes: 1, 2, 4, 8… With 20 levels a million fit, so finding any of them costs 20 steps at most. A list would need up to a million.

### 3 · Going through it in order

To visit all the nodes of a tree you have to decide in what order. The **in-order** traversal visits everything on the left first, then the node and then everything on the right.

:::{tip} Predict
40, 20, 60, 10 and 30 are inserted. What does `in_order` print?
:::

```c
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

int main(void) {
    int values[] = {40, 20, 60, 10, 30};
    struct tree *root = NULL;
    for (int i = 0; i < 5; i++)
        root = insert(root, values[i]);
    in_order(root);
    printf("\n");
    release(root);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/13-arboles-3.json","config":{"etiqueta":"in order","idea":"Left, node, right: in a search tree, this traversal visits the values from least to greatest.","titulo":"A tree that comes out sorted"}}
```

It prints `10 20 30 40 60`, sorted, even though they were inserted out of order. It is the rule of the search tree: everything to the left of a node is less than it, so it comes out earlier, and everything to the right comes out later.

`in_order` goes down to the left as far as the 10, which has no children: it prints it and goes back to the 20, which prints itself and goes down to its right, the 30. And so it goes up and down. The stack in the viewer grows and shrinks with the shape of the tree: it never has more frames of `in_order` than there are levels, plus one for the `NULL` of the leaves.

If you change the order of the three lines you get the other two traversals: the node before its children (**preorder**) or after them (**postorder**). `release` is a postorder traversal.

### 4 · A tree that is a list

The shape of the tree depends on the order in which the values arrive.

:::{tip} Predict
`good` and `bad` get the same five numbers, 10, 20, 30, 40 and 50, in a different order. `bad` gets them already sorted. What is the **height** of each one, the number of levels?
:::

```c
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

int height(const struct tree *a) {
    if (a == NULL)
        return 0;
    int i = height(a->left), d = height(a->right);
    return 1 + (i > d ? i : d);
}

int main(void) {
    struct tree *good = NULL, *bad = NULL;
    int shuffled[] = {30, 20, 40, 10, 50};
    for (int i = 0; i < 5; i++) {
        good = insert(good, shuffled[i]);
        bad = insert(bad, (i + 1) * 10);
    }
    printf("%d %d\n", height(good), height(bad));
    release(good);
    release(bad);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/13-arboles-4.json","config":{"etiqueta":"degenerate","idea":"If the values arrive already sorted, each one goes to the right of the previous one: the tree turns into a list, and searching is back to going through all of it.","titulo":"Five levels for five nodes"}}
```

It prints `3 5`. In `good`, the 30 is the root, with the 20 and the 40 below it, and the 10 and the 50 on the third level. In `bad`, each number is greater than all the previous ones, so it always goes to the right of the last one: 10, 20, 30, 40, 50, a row. In the viewer, the nodes of `bad` all have `left` set to `NULL` and their `right` leads to the next one. It is a linked list with an extra arrow that is never used.

It is a **degenerate** tree, and searching it costs as much as searching a list. And data that arrives already sorted is very common: dates, student numbers. That is why real trees **rebalance** themselves when you insert: some rotate a few nodes and others, like the ones in databases, keep several values in each node and split it when it fills up, so that no branch gets too long.

### 5 · Look before you go in

:::{tip} Predict
`contains` looks for a value and returns 1 if it is there and 0 if it isn't. With the 30 it works. And with the 40, which isn't there?
:::

```c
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
    while (a->value != x && a != NULL)
        a = x < a->value ? a->left : a->right;
    return a != NULL;
}

int main(void) {
    struct tree *root = insert(insert(NULL, 50), 30);
    printf("%d\n", contains(root, 30));
    printf("%d\n", contains(root, 40));
    release(root);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/13-arboles-5.json","config":{"etiqueta":"order of the &&","idea":"&& checks from left to right and stops as soon as something fails. If it reads a->value before checking whether a is NULL, it is too late.","titulo":"Asking in the wrong order"}}
```

With the 40, `a` goes down from the 50 to the 30, and from the 30 to its right, which is `NULL`. The condition on line 36 is checked again, and the first thing it does is read `a->value`: the value of a node at address 0. `SIGSEGV`.

The check `a != NULL` is there, but it comes too late. `&&` looks at its conditions from left to right and stops as soon as one is false: it is the short-circuit evaluation from chapter 4. Written the other way around, `a != NULL && a->value != x`, if `a` is `NULL` the first one is already false and `a->value` is never read. With pointers, you first check that it isn't `NULL`, and then you go in.

::::{div}
:class: afondo
### 6 · Level by level, with a queue

The in-order traversal goes down one branch to the bottom before it moves on to the next one: it is a **depth-first** traversal, and the stack that guides it is the call stack. To go through the tree **level by level**, the root, then its children, then its grandchildren, you need a queue like the one in chapter 12.

:::{tip} Predict
In what order does `by_level` print the six values?
:::

```c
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

void by_level(const struct tree *root, const struct tree *queue[]) {
    int first = 0, last = 0;
    if (root != NULL)
        queue[last++] = root;
    while (first < last) {
        const struct tree *a = queue[first++];
        printf("%d ", a->value);
        if (a->left != NULL)
            queue[last++] = a->left;
        if (a->right != NULL)
            queue[last++] = a->right;
    }
    printf("\n");
}

int main(void) {
    int values[] = {50, 30, 70, 20, 40, 60};
    const struct tree *queue[8] = {NULL};
    struct tree *root = NULL;
    for (int i = 0; i < 6; i++)
        root = insert(root, values[i]);
    by_level(root, queue);
    release(root);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/13-arboles-6.json","config":{"etiqueta":"by level","idea":"A queue of pending nodes: you take one out, visit it and put its children at the end. That way each level is finished before the next one starts.","titulo":"Level by level"}}
```

It prints `50 30 70 20 40 60`. The queue is an array of pointers to nodes that lives in `main` and is passed to `by_level`, like any array in chapter 7: in the viewer, each box has an arrow to the block it stores. It starts with the root. On each pass the first one waiting is taken out and printed, and its children are put at the end of the queue. Since the children of the 30 go behind the 70, the 70 comes out before them.

Here the queue isn't circular: with 6 nodes and 8 boxes, there is no need. `first` moves forward, so does `last`, and the queue is empty when one catches up with the other. This traversal, breadth-first, is the one that finds the shortest path in a maze or in a network: it looks first at everything that is one step away, then at two…
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Data sorted for fast searching | A tree by hand | There is no built-in tree: a sorted list and `bisect` | `BTreeSet` and `BTreeMap` |
| Inserting | Going down to a gap | `bisect.insort(my_list, x)`, which shifts the ones behind | `my_set.insert(x)`, and it rebalances itself |
| Going through it in order | Recursion: left, node, right | The list is already sorted | Going through the `BTreeSet` gives the values from least to greatest |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. A `BTreeSet` is a **B-tree**: each node stores several values side by side and has more than two children, so that the processor reads fewer pieces of memory. It is the same kind of tree that database indexes use.
:::

## Connections

- The indexes in [chapter 18 of the SQL book](https://sql.antonychanes.com/en/chapters/indexes) are B-trees: that is why a `WHERE` on a column with an index doesn't read the whole table.
- Chapter 15 sorts with `qsort` and searches with `bsearch` in a sorted array: binary search, the same “greater or less?”, without nodes or arrows.

## What is still missing

A balanced tree finds any value among a million in about 20 steps. It is much better than a list, but each step is a jump to another block on the heap. Can you find a value in a single step, going straight to its spot, as with a locker whose number tells you where your clothes are? That is chapter 14: hash tables.

## Exercises

1. **Drawing.** Draw the tree you get when you insert 8, 3, 10, 1, 6, 14 and 4, in that order. What does the in-order traversal print? What is its height?

2. **The minimum.** Write `int minimum(const struct tree *a)`, without recursion, for a tree that isn't empty. Where do you always find the minimum? And the maximum?

3. **Counting.** Write a recursive `int count(const struct tree *a)` that returns how many nodes a tree has.

4. **The other two traversals.** With the tree in section 3, what do the preorder and postorder traversals print?

5. **How many questions.** How many steps, at most, does a search take in a balanced tree of 1,000,000 nodes? And in a degenerate one?

6. **Repeated values.** What does `insert` do with a value that is already there? Insert 50 twice and see where the second one ends up.

::::{div}
:class: afondo
7. **Erasing.** Erasing a leaf is easy, and so is a node with a single child: the child takes its place. And a node with two children? Write `struct tree *erase(struct tree *a, int x)`, which in that case copies the minimum of its right subtree into the node and then erases that minimum. Try it by erasing the 30 from the tree in section 1.

8. **Is it a search tree?** Write `int is_search_tree(const struct tree *a, long min, long max)`, which checks that all the values are between `min` and `max` and that the rule holds at every node. Why isn't it enough to compare each node with its two children?
::::

## Answers

1. The root is the 8. To its left, the 3, with the 1 to the left and the 6 to the right; the 4 hangs to the left of the 6. To the right of the 8, the 10, with the 14 to its right. In order: `1 3 4 6 8 10 14`. Height 4: 8, 3, 6, 4.
2. `int minimum(const struct tree *a) { while (a->left != NULL) a = a->left; return a->value; }`. You always find the minimum by going down to the left until you can't go any further, and the maximum by going down to the right.
3. `int count(const struct tree *a) { if (a == NULL) return 0; return 1 + count(a->left) + count(a->right); }`. With the tree in section 1, 5.
4. Preorder, the node before its children: `40 20 10 30 60`. Postorder, after them: `10 30 20 60 40`.
5. 20 steps: 2²⁰ − 1 = 1,048,575 nodes fit in 20 levels. In a degenerate one, up to 1,000,000.
6. An equal value isn't less, so it goes to the right. The second 50 goes into the right subtree and, since everything there is greater than it, goes down to the left until it finds a gap; if there is nothing on the right, it ends up right there. With the tree in section 1, to the left of the 70. Many trees prefer not to store repeated values: if the value is already there, they do nothing.

::::{div}
:class: afondo
7. With two children, the minimum of the right subtree is the next one in order: if you put it in the place of the erased one, the rule still holds. When you erase the 30 from the tree in section 1, the 40 takes its place, and the in-order traversal ends up as `20 40 50 70`. The complete solution, checked, is in [`checks/13-trees-g.c`](https://github.com/achanesespigares/c-acinstitut/blob/main/en/checks/13-trees-g.c), in the book's repository.
8. `int is_search_tree(const struct tree *a, long min, long max) { if (a == NULL) return 1; if (a->value < min || a->value > max) return 0; return is_search_tree(a->left, min, a->value - 1L) && is_search_tree(a->right, a->value, max); }`, and you call it with `INT_MIN` and `INT_MAX`, from `<limits.h>`. The limits are `long` so that the subtraction doesn't overflow if a value is `INT_MIN`. Comparing with the children isn't enough: in a tree with root 50, a 30 to its left and a 60 to the right of the 30, each node follows the rule with its children, but the 60 is to the left of the 50.
::::
