---
title: Linked lists
subtitle: Each piece of data knows where the next one is
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

In a treasure hunt, nobody gives you the list of places you are going to visit. They give you the first clue, and each clue says where the next one is. The last one says “the end”. The clues can be scattered all over the neighborhood: what puts them in order isn't where they are, but what each one says.

And adding a stop in the middle is easy. You change what one clue says so that it leads to the new one, and the new one leads to where the other one used to lead. None of the rest moves.

## The question

An array stores its data side by side, one after another. To put a value at the beginning of an array of a million, you have to shift a million values. Can you store a row of data without it being side by side in memory?

## The idea

Each value goes in a block of its own on the heap, a **node**, together with the address of the next node:

```c
struct node {
    int value;
    struct node *next;
};
```

A `struct` can store a pointer to another `struct` of its own type: it is the clue that leads to the next one. The **list** is a pointer to the first node. The last node has `next` set to `NULL`: that is “the end”. And the empty list is a pointer set to `NULL`.

## Building it

### 1 · Three nodes in a chain

All the programs in the chapter use the same function, `new_node`, which asks the heap for a node and gives a value to its two fields. If `malloc` fails, `exit(1)`, from `<stdlib.h>`, ends the program on the spot: that way you don't have to check for `NULL` every time.

:::{tip} Predict
The first node created is the one with the 30. In what order does line 23 print the values?
:::

```c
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

int main(void) {
    struct node *c = new_node(30, NULL);
    struct node *b = new_node(20, c);
    struct node *a = new_node(10, b);
    for (struct node *p = a; p != NULL; p = p->next)
        printf("%d ", p->value);
    printf("\n");
    free(a);
    free(b);
    free(c);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/11-listas-1.json","config":{"etiqueta":"nodes","idea":"A linked list is a chain of blocks on the heap: each one stores a value and the address of the next one. The last one points to NULL.","titulo":"Three nodes and their arrows"}}
```

It prints `10 20 30`. The node with the 30 is created first, and it is `block 1`, but the order of the list isn't given by where each block is: it is given by the arrows. `a` points to `block 3`, the one with the 10. Its `next` leads to `block 2`, the one with the 20, and the `next` of that one leads to `block 1`, the one with the 30, whose `next` is `NULL`.

In the viewer, each node is shown field by field, like the cards in chapter 9: `value` at `+0`, 4 bytes of padding and `next` at `+8`. 16 bytes per node. The header of each block says which variables on the stack store its address: `← a`, `← b`, `← c`.

The loop on line 22 is the way to go through a list: `p` starts at the first node and, on each pass, jumps to `p->next`. When it gets to `NULL`, it is over.

### 2 · Growing at the front

With a function that adds nodes, you can build the list in a loop.

:::{tip} Predict
`list` starts empty, and each pass puts a new node at the front. What is the value of the first node at the end?
:::

```c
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

int length(const struct node *p) {
    int n = 0;
    while (p != NULL) {
        n++;
        p = p->next;
    }
    return n;
}

void release(struct node *p) {
    while (p != NULL) {
        struct node *next = p->next;
        free(p);
        p = next;
    }
}

int main(void) {
    struct node *list = NULL;
    for (int x = 1; x <= 3; x++)
        list = new_node(x * 10, list);
    printf("%d nodes, the first one is %d\n", length(list), list->value);
    release(list);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/11-listas-2.json","config":{"etiqueta":"at the front","idea":"Putting a node at the front costs the same with 3 nodes as with a million: a new node that points to the one that used to be first.","titulo":"A list that grows at the front"}}
```

Line 38 creates a node whose `next` is the one that was first until now, and makes it the first. With 10, 20 and 30, the list ends up as `30 20 10`: the last one in is at the front. It prints `3 nodes, the first one is 30`.

Putting a node at the front doesn't move any of the others: it costs the same with 3 nodes as with a million. The price comes elsewhere. To get to node number one thousand you have to go through the 999 before it: there is no `list[999]`. `length` does it that way, counting as it jumps.

`release` goes through the list too, with one precaution: it stores `p->next` in `next` **before** `free(p)`. After the `free`, the node no longer belongs to the program, and reading its `next` would be using a dangling pointer, as in chapter 10.

### 3 · Inserting and erasing in the middle

In an array, putting a value in the middle or taking one out means moving everything after it. In a list, changing arrows is enough.

:::{tip} Predict
The list starts as `10 30`. How many arrows change when you put the 20 in the middle? And when you take it out afterward?
:::

```c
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

void print(const struct node *p) {
    for (; p != NULL; p = p->next)
        printf("%d ", p->value);
    printf("\n");
}

void release(struct node *p) {
    while (p != NULL) {
        struct node *next = p->next;
        free(p);
        p = next;
    }
}

int main(void) {
    struct node *list = new_node(10, new_node(30, NULL));
    list->next = new_node(20, list->next);
    print(list);
    struct node *to_erase = list->next;
    list->next = to_erase->next;
    free(to_erase);
    print(list);
    release(list);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/11-listas-3.json","config":{"etiqueta":"insert and erase","idea":"Inserting a node means making it point to the one that came next, and making the previous one point to it. Erasing it means skipping it and freeing it.","titulo":"Changing arrows"}}
```

Line 34 does both things from the treasure hunt at once. `new_node(20, list->next)` creates a node that points to where the 10 was pointing, the 30. And `list->next = …` makes the 10 point to the new node. Two arrows, and the list is `10 20 30`.

To erase the 20, line 36 stores its address in `to_erase`, line 37 makes the 10 skip it and point to the 30, and line 38 frees it. This time changing a single arrow is enough, and now the list is `10 30`. The order matters: if line 38 came before line 37, `to_erase->next` would be read from a block that has already been freed.

### 4 · The function that doesn't change the list

Putting a node at the front looks like a job for a one-line function.

:::{tip} Predict
`add_first` puts the 10 in front of the 20. What does line 39 print?
:::

```c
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

void print(const struct node *p) {
    for (; p != NULL; p = p->next)
        printf("%d ", p->value);
    printf("\n");
}

void release(struct node *p) {
    while (p != NULL) {
        struct node *next = p->next;
        free(p);
        p = next;
    }
}

void add_first(struct node *list, int value) {
    list = new_node(value, list);
}

int main(void) {
    struct node *list = new_node(20, NULL);
    add_first(list, 10);
    print(list);
    release(list);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/11-listas-4.json","config":{"etiqueta":"copy of the pointer","idea":"A function gets a copy of the pointer to the list. Changing the copy doesn't change its caller's list.","titulo":"A node that gets lost"}}
```

It prints `20`. The 10 isn't there.

It is the mistake from chapter 6 in another disguise. `add_first` gets a **copy** of `list`: a variable of its own, with the same address inside. Line 33 creates the node with the 10 and makes the copy point to it, but the `list` in `main` still points to the 20. When the function returns, the copy disappears, and nobody is left who knows where the node with the 10 is. The viewer marks it as **lost**: a leak.

There are two fixes. The one we have already used: have the function return the new list, `list = add_first(list, 10);`, like `new_node` in section 2. The other one is to give the function the address of `list`, so that it can change it. That is the next section.

::::{div}
:class: afondo
### 5 · A pointer to the pointer

For a function to change its caller's `int`, it takes an `int *`. For it to change a `struct node *`, it takes a `struct node **`: the address of the pointer.

:::{tip} Predict
Now `add_first` gets `&list`. What does line 39 print?
:::

```c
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

void print(const struct node *p) {
    for (; p != NULL; p = p->next)
        printf("%d ", p->value);
    printf("\n");
}

void release(struct node *p) {
    while (p != NULL) {
        struct node *next = p->next;
        free(p);
        p = next;
    }
}

void add_first(struct node **list, int value) {
    *list = new_node(value, *list);
}

int main(void) {
    struct node *list = new_node(20, NULL);
    add_first(&list, 10);
    print(list);
    release(list);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/11-listas-5.json","config":{"etiqueta":"pointer to pointer","idea":"With the address of the pointer, the function can change where its caller's list points.","titulo":"Changing the list from inside"}}
```

It prints `10 20`. `list`, inside `add_first`, points to the `list` variable in `main`: its arrow crosses into the frame below. `*list` is that variable, and line 33 changes it, through the pointer, so that it points to the new node. It is the `**pp` from chapter 6, finally put to use.

With this trick, erasing a node doesn't need to treat the first one separately either: exercise 7 does it.

### 6 · Turning it around

Reversing a list doesn't move any node: it turns each arrow around.

:::{tip} Predict
`reverse` goes through the list with three pointers: `previous`, `p` and `next`. What does line 46 print?
:::

```c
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

void print(const struct node *p) {
    for (; p != NULL; p = p->next)
        printf("%d ", p->value);
    printf("\n");
}

void release(struct node *p) {
    while (p != NULL) {
        struct node *next = p->next;
        free(p);
        p = next;
    }
}

struct node *reverse(struct node *p) {
    struct node *previous = NULL;
    while (p != NULL) {
        struct node *next = p->next;
        p->next = previous;
        previous = p;
        p = next;
    }
    return previous;
}

int main(void) {
    struct node *list = new_node(10, new_node(20, new_node(30, NULL)));
    list = reverse(list);
    print(list);
    release(list);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/11-listas-6.json","config":{"etiqueta":"reversing","idea":"Reversing a list means going through it and making each node point to the previous one. You need to store the next one before you change the arrow.","titulo":"The arrows the other way around"}}
```

It prints `30 20 10`. On each pass, line 35 stores where the node was leading, line 36 turns its arrow around, and lines 37 and 38 move the two pointers forward. Look at the viewer: the three blocks don't move, only their `next` changes. At the end, `previous` points to the one that used to be last, which is now first.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| A linked list | By hand: a `struct` with a pointer to the next one | It doesn't come ready-made | `LinkedList`, in the standard library |
| The everyday “list” | The array from chapter 7 | `list`: internally, a side-by-side row that grows | `Vec`: a side-by-side row that grows |
| Putting a value at the front | A new node and an arrow | `my_list.insert(0, x)` shifts all the others | `push_front` in `LinkedList`; `insert(0, x)` in `Vec` shifts them all |
| Freeing | Node by node, storing the next one | Automatic | Automatic |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. Neither Python nor Rust uses linked lists by default: a side-by-side row is much faster to go through, because the processor reads memory in contiguous pieces. The linked list wins when a lot of data is inserted and erased in the middle and you already have a pointer to the place.
:::

## Connections

- The `list` in [chapter 22 of the Python book](https://python.antonychanes.com/en/chapters/lists-in-depth) isn't a linked list: it is a side-by-side row of pointers that grows like the `realloc` in chapter 10.
- The chapters that follow are built with nodes: a stack and a queue are lists in which only the ends are touched (chapter 12), and a tree is a node with two arrows (chapter 13).

## What is still missing

In section 2, the last node in ends up at the front, and it is the first one you see. What is a row like that good for, one in which the last to arrive is the first to leave? And how do you make the opposite, the line at the supermarket, in which the first to arrive is the first to leave, without going through the whole list every time? That is chapter 12: stacks and queues.

## Exercises

1. **Adding.** Write `int sum(const struct node *p)`, which adds up the values in a list. With `10 20 30`, 60.

2. **Finding.** Write `struct node *find(struct node *p, int x)`, which returns the first node whose value is `x`, or `NULL` if there is none.

3. **At the end.** Write `struct node *add_last(struct node *list, int x)`, which adds a node at the end and returns the list. Watch out for the empty list. With `n` nodes, how many jumps does it make before it attaches the new one?

4. **The size of a node.** Why is `sizeof(struct node)` 16, if an `int` and a pointer add up to 12? How much does a list of a million integers take up in total, not counting what the heap uses for each block? And an array?

5. **Freeing badly.** What is wrong with `for (struct node *p = list; p != NULL; p = p->next) free(p);`? Compile it with `-fsanitize=address` and see what it says.

6. **The empty list.** What do `print(NULL)` and `length(NULL)` give? Do you have to treat the empty list separately?

::::{div}
:class: afondo
7. **Erasing without special cases.** Write `void erase(struct node **p, int x)`, which erases the first node whose value is `x`, with a pointer to a pointer that moves along the `next` fields. Why is there no need to treat the first node separately?

8. **A list that bites its own tail.** If the last node points to the first one, `print` never ends. Write `int has_cycle(const struct node *p)` with two pointers: one moves one node per pass, and the other moves two. Why, if there is a cycle, do they end up meeting?
::::

## Answers

1. `int sum(const struct node *p) { int s = 0; for (; p != NULL; p = p->next) s += p->value; return s; }`. It gives 60.
2. `struct node *find(struct node *p, int x) { for (; p != NULL; p = p->next) if (p->value == x) return p; return NULL; }`. Searching a list means going through it: there are no shortcuts.
3. `struct node *add_last(struct node *list, int x) { struct node *n = new_node(x, NULL); if (list == NULL) return n; struct node *p = list; while (p->next != NULL) p = p->next; p->next = n; return list; }`. With `n` nodes, `n - 1` jumps to the last one. To add at the end without going through the list, you have to store a pointer to the last one too: that is the queue in chapter 12.
4. Because of the padding from chapter 9: the pointer needs to start at a multiple of 8, so there are 4 bytes of padding behind `value`. A million nodes are 16,000,000 bytes. And the heap uses more: in the viewer, the 16-byte blocks are 32 bytes apart, because each one has the heap's bookkeeping in front of it. An array of a million `int`s takes up 4,000,000.
5. After `free(p)`, the `p = p->next` part of the `for` reads the `next` of a freed node. GCC already warns you when you compile: `pointer 'p' used after 'free'`. When you run it, it may work by chance, or not: glibc writes its own data inside the freed block, right where `next` was. AddressSanitizer stops it on the first pass: `heap-use-after-free`, `READ of size 8`, the 8 bytes of the pointer. You have to store the next one beforehand, as `release` does.
6. `print(NULL)` prints an empty line and `length(NULL)` gives 0. Both loops check `p != NULL` before going in, so the empty list doesn't need a separate case.

::::{div}
:class: afondo
7. `void erase(struct node **p, int x) { while (*p != NULL && (*p)->value != x) p = &(*p)->next; if (*p != NULL) { struct node *b = *p; *p = b->next; free(b); } }`. `p` points first to the variable `list` and then to the `next` field of each node: in both cases it is “the arrow that leads to this node”, and changing it works the same for the first one as for the rest.
8. `int has_cycle(const struct node *p) { const struct node *slow = p, *fast = p; while (fast != NULL && fast->next != NULL) { slow = slow->next; fast = fast->next->next; if (slow == fast) return 1; } return 0; }`. Without a cycle, the fast one gets to `NULL`. With a cycle, both end up going around it, and on each pass the fast one gains one node on the slow one: the distance between them goes down one by one to 0. It is Floyd's tortoise and hare algorithm.
::::
