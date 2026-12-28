---
title: Stacks and queues
subtitle: Last in, or first in
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

At the kitchen sink, the clean plates are stacked: the last one to be dried ends up on top, and it is the first one you pick up to set the table. Nobody pulls out the one at the very bottom.

In the line at the supermarket the opposite happens: the first to arrive is the first to pay. Newcomers go to the end, and the cashier serves from the front.

Two ways of keeping things for later, and both are simple because you only touch one end or both ends, never the middle.

## The question

In chapter 11, the last node to go in at the front was the first one you saw. What is a row like that good for? And how do you make one in which the first to go in is the first to come out, without going through the whole list every time someone arrives?

## The idea

- A **stack** lets you put things in and take them out at one end only, the **top**. The last thing in is the first one out. The two operations are called `push`, put in, and `pop`, take out.
- A **queue** puts things in at one end, the back, and takes them out at the other, the front. The first thing in is the first one out.

Both can be made with a linked list or with an array. What defines them isn't how they store the data, but where they let it in and out.

## Building it

### 1 · A stack made of nodes

A stack is a linked list in which only the first node is touched. To avoid passing pointers to pointers, the stack is a `struct` with one field, `top`, and the functions take its address.

:::{tip} Predict
1, 2 and 3 are pushed, and then they are all popped. In what order do they come out?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct node {
    int value;
    struct node *next;
};

struct stack {
    struct node *top;
};

void push(struct stack *p, int value) {
    struct node *n = malloc(sizeof(struct node));
    if (n == NULL)
        exit(1);
    n->value = value;
    n->next = p->top;
    p->top = n;
}

int pop(struct stack *p) {
    struct node *n = p->top;
    int value = n->value;
    p->top = n->next;
    free(n);
    return value;
}

int main(void) {
    struct stack p = {NULL};
    for (int i = 1; i <= 3; i++)
        push(&p, i);
    while (p.top != NULL)
        printf("%d ", pop(&p));
    printf("\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/12-pilas-1.json","config":{"etiqueta":"stack","idea":"A stack puts in and takes out at the top: the last node in is the first one out.","titulo":"In and out at the top"}}
```

It prints `3 2 1`. `push` is the `add_first` from chapter 11: a new node that points to the old top, and then it becomes the top. Look at line 19: `p->top` changes through the pointer `p`, so what changes is the stack in `main`.

`pop` does the opposite: it stores the top node and its value, moves the top to the next one and frees the node. When the top is `NULL` again, the stack is empty and the loop on line 34 ends. Nothing is left on the heap: each `push` had its `pop`, and each `malloc` had its `free`.

### 2 · Parentheses that close properly

A stack remembers what is still to be closed, in the order in which it has to be closed. It is just what a compiler needs in order to know whether the braces, brackets and parentheses in a program are in the right places.

:::{tip} Predict
`{a[(b)c]}` is properly closed and `(a]` isn't. What is on the stack right before the `b` is read?
:::

```c
#include <stdio.h>

char partner(char closer) {
    if (closer == ')')
        return '(';
    if (closer == ']')
        return '[';
    return '{';
}

int balanced(const char *s) {
    char stack[16] = "";
    int n = 0;
    for (; *s != '\0'; s++) {
        if (*s == '(' || *s == '[' || *s == '{') {
            if (n == 15)
                return 0;
            stack[n++] = *s;
        } else if (*s == ')' || *s == ']' || *s == '}') {
            if (n == 0 || stack[n - 1] != partner(*s))
                return 0;
            stack[--n] = '\0';
        }
    }
    return n == 0;
}

int main(void) {
    printf("%d\n", balanced("{a[(b)c]}"));
    printf("%d\n", balanced("(a]"));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/12-pilas-2.json","config":{"etiqueta":"parentheses","idea":"Each symbol that opens is pushed onto the stack. Each one that closes has to match the top, and pops it.","titulo":"What is still to be closed"}}
```

This stack is an array of `char` with a counter, `n`, that says how many there are. Since the array starts out full of zeros and line 22 puts a zero back when it pops, the viewer shows it as text: before the `b`, the stack is `{[(`. What is still to be closed, with the most urgent at the end.

Each symbol that closes looks at the top, `stack[n - 1]`: if it isn't its partner, the expression is wrong. At the end, the stack has to be empty. So there are three ways to fail: closing with the wrong symbol, as in `(a]`, closing something that was never opened, and leaving something open. Line 29 prints `1` and line 30 prints `0`.

Line 16 takes care of the other edge: with 15 open symbols, the stack is full (the last place is kept for the zero), and the function gives up instead of writing outside the array.

### 3 · A queue with two pointers

A queue puts in at the back and takes out at the front. With a list, taking out at the front is easy, but putting in at the back would mean going through all of it to find the last node. The solution is to store a pointer to the last one too.

:::{tip} Predict
1, 2 and 3 are enqueued, and then they are all dequeued. In what order do they come out? What is `c.last` at the end?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct node {
    int value;
    struct node *next;
};

struct queue {
    struct node *first;
    struct node *last;
};

void enqueue(struct queue *c, int value) {
    struct node *n = malloc(sizeof(struct node));
    if (n == NULL)
        exit(1);
    n->value = value;
    n->next = NULL;
    if (c->last == NULL)
        c->first = n;
    else
        c->last->next = n;
    c->last = n;
}

int dequeue(struct queue *c) {
    struct node *n = c->first;
    int value = n->value;
    c->first = n->next;
    if (c->first == NULL)
        c->last = NULL;
    free(n);
    return value;
}

int main(void) {
    struct queue c = {NULL, NULL};
    for (int i = 1; i <= 3; i++)
        enqueue(&c, i);
    while (c.first != NULL)
        printf("%d ", dequeue(&c));
    printf("\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/12-pilas-3.json","config":{"etiqueta":"queue","idea":"A queue stores where it starts and where it ends: it puts in behind the last one and takes out the first one, without going through anything.","titulo":"First come, first served"}}
```

It prints `1 2 3`. `enqueue` attaches the new node behind the last one, line 23, and makes it the last one, line 24. If the queue was empty, the new node is both the first and the last: that is the case on line 21. Putting in costs the same with 3 nodes as with a million.

`dequeue` takes out the first one, like the stack's `pop`. When it takes out the last one left, line 32 sets `last` to `NULL` as well. Otherwise it would be left pointing to a freed node, and the next `enqueue` would write in it.

### 4 · A queue in an array that wraps around

With an array of a fixed size, a queue has a problem: if it takes out at the front and puts in at the back, the start keeps moving along, and when you get to the end of the array there is no room left even if there are gaps at the front. The solution is to wrap around: after the last place comes the first one again. It is a **circular queue**.

`#define CAP 4` asks the preprocessor, the one from chapter 1, to replace `CAP` with `4` throughout the program before it is compiled. That way the size is written only once.

:::{tip} Predict
There is room for 4. 1, 2 and 3 go in, two come out, and 4, 5 and 6 go in. Which box of the array does the 6 land in?
:::

```c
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
    struct queue c = {{0}, 0, 0};
    enqueue(&c, 1);
    enqueue(&c, 2);
    enqueue(&c, 3);
    printf("%d ", dequeue(&c));
    printf("%d\n", dequeue(&c));
    enqueue(&c, 4);
    enqueue(&c, 5);
    enqueue(&c, 6);
    while (c.n > 0)
        printf("%d ", dequeue(&c));
    printf("\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/12-pilas-4.json","config":{"etiqueta":"circular","idea":"In a circular queue, the index wraps around with the remainder of a division: after the last place comes the first one.","titulo":"Four places in a circle"}}
```

The queue doesn't store where it ends: it stores where it starts, `start`, and how many there are, `n`. The place for the next one is `(start + n) % CAP`, the remainder of dividing by 4, which always falls between 0 and 3.

After the 1 and the 2 are taken out, `start` is 2 and only the 3 is left in the queue, in `data[2]`. The 4 goes to `data[3]`. The 5 should go in place 4, which doesn't exist: `(2 + 2) % 4` is 0, and it goes to `data[0]`, where the 1 was. The 6 goes to `data[1]`. In the viewer, the array ends up as `{5, 6, 3, 4}`, but the queue, read from `start`, is `3 4 5 6`. That is what line 36 prints.

### 5 · Popping an empty stack

And what if you pop a stack that has nothing in it?

:::{tip} Predict
One number is pushed and two are popped. What happens in the second `pop`?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct node {
    int value;
    struct node *next;
};

struct stack {
    struct node *top;
};

void push(struct stack *p, int value) {
    struct node *n = malloc(sizeof(struct node));
    if (n == NULL)
        exit(1);
    n->value = value;
    n->next = p->top;
    p->top = n;
}

int pop(struct stack *p) {
    struct node *n = p->top;
    int value = n->value;
    p->top = n->next;
    free(n);
    return value;
}

int main(void) {
    struct stack p = {NULL};
    push(&p, 1);
    printf("%d\n", pop(&p));
    printf("%d\n", pop(&p));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/12-pilas-5.json","config":{"etiqueta":"empty stack","idea":"Popping an empty stack means reading the value of a node that doesn't exist: the pointer is NULL.","titulo":"One pop too many"}}
```

The first `pop` takes out the 1, and the top goes back to `NULL`. In the second one, `n` is `NULL`, and line 24 tries to read `n->value`: the value of a node at address 0. The system stops the program with `SIGSEGV`, like the `NULL` in chapter 6.

`pop` can't return anything sensible from an empty stack. Whoever calls it has to ask first, `p.top != NULL`, as the loop in section 1 does. Or `pop` can return whether it was able to take something out and give the value through a pointer: `int pop(struct stack *p, int *value)`, which returns 0 if the stack is empty. That is how exercise 2 does it.

::::{div}
:class: afondo
### 6 · A calculator without parentheses

In **reverse Polish notation**, the operator goes after its two numbers: `3 4 +` is 3 + 4. That way you don't need parentheses: `3 4 + 2 *` is (3 + 4) · 2. HP calculators worked like this, and the calculation is done with a stack.

:::{tip} Predict
Each number is pushed onto the stack; each operator pops two, does its operation and pushes the result. What does line 17 print?
:::

```c
#include <stdio.h>
#include <ctype.h>

int main(void) {
    const char *expr = "3 4 + 2 *";
    int stack[8] = {0};
    int n = 0;
    for (const char *s = expr; *s != '\0'; s++) {
        if (isdigit((unsigned char) *s))
            stack[n++] = *s - '0';
        else if (*s == '+' || *s == '*') {
            int b = stack[--n];
            int a = stack[--n];
            stack[n++] = *s == '+' ? a + b : a * b;
        }
    }
    printf("%d\n", stack[0]);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/12-pilas-6.json","config":{"etiqueta":"reverse Polish","idea":"With the operator after the numbers, a stack is all you need to calculate, with no parentheses and no precedence.","titulo":"3 4 + 2 *"}}
```

It prints `14`. Look at the stack in the viewer: the 3 goes in, the 4 goes in; the `+` takes out the 4 and the 3 and puts in a 7; the 2 goes in; the `*` takes out the 2 and the 7 and puts in a 14. At the end, only the result is left on the stack.

The boxes above `n` keep old values, like the 2 in `stack[1]`. It doesn't matter: as far as the stack is concerned, only what is below `n` counts.

`isdigit`, from `<ctype.h>`, says whether a character is a digit, and `*s - '0'` turns it into its value: the codes from `'0'` to `'9'` are consecutive, so `'3' - '0'` is 3. The `(unsigned char)` prevents a failure with bytes above 127, like those of the `ë` in chapter 8.

Python does the same with the expressions in a program: it rewrites them in this order and evaluates them with a stack. And the program itself, when it runs, keeps its calls in another one: the stack from chapter 5, in which the last function called is the first one to return.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Stack | By hand: a list or an array with a counter | `list`: `append` and `pop` | `Vec`: `push` and `pop` |
| Popping an empty stack | `SIGSEGV`, or whatever is in memory | An `IndexError` | `pop()` returns `None` |
| Queue | By hand: two pointers, or a circular array | `collections.deque`: `append` and `popleft` | `VecDeque`: `push_back` and `pop_front` |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. `deque` and `VecDeque` put in and take out at both ends without moving anything. Rust's `VecDeque` is a circular array like the one in section 4, and it grows when it fills up.
:::

## Connections

- The call stack in chapter 5 is a real stack: each call puts a frame on top, and each `return` takes it off.
- In chapter 13, going through a tree level by level uses a queue, and going through it depth first uses a stack.

## What is still missing

Finding a value in a list, in a stack or in a queue means going through them until you find it: with a million nodes, up to a million jumps. Nobody searches a phone book like that: you open it in the middle and rule out the wrong half. What if each node had two arrows, one toward the smaller values and one toward the bigger ones? That is chapter 13: binary trees.

## Exercises

1. **The order they come out.** With an empty stack: `push(1)`, `push(2)`, `pop`, `push(3)`, `pop`, `pop`. What do the three `pop` calls give? And with a queue, changing `push` to `enqueue` and `pop` to `dequeue`?

2. **A `pop` that tells you.** Write `int safe_pop(struct stack *p, int *value)`, which returns 0 if the stack is empty and 1 if it has taken something out, leaving the value in `*value`. Try it by popping twice from a stack with a single number.

3. **Three ways to fail.** What does `balanced` return with `"(]"`, with `"(("` and with `"())"`? Which of the three checks catches it in each case?

4. **Without a pointer to the last one.** If the queue in section 3 didn't store `last`, how many jumps would `enqueue` make with a queue of `n` nodes?

5. **Wrapping around.** In the circular queue in section 4, with `start` at 3 and 2 elements, which box does the next one go in? What does `enqueue` do if the queue already has 4?

6. **Emptying the stack.** Write `void clear(struct stack *p)`, which frees all the nodes of a stack. Use `pop`.

::::{div}
:class: afondo
7. **A longer calculation.** With the program in section 6, what does `5 1 2 + 4 * + 3 -` give? You'll have to add subtraction, taking care with the order of the two numbers.

8. **Turning text around.** With a stack of `char`, write a program that prints `Home` backward: `emoH`.
::::

## Answers

1. With the stack: `2`, `3` and `1`. With the queue: `1`, `2` and `3`, in the order in which they went in.
2. `int safe_pop(struct stack *p, int *value) { if (p->top == NULL) return 0; *value = pop(p); return 1; }`. With a single number, the first call returns 1 and leaves the number; the second one returns 0 and doesn't touch `*value`.
3. All three give 0. `"(]"` is caught by the comparison with the partner: the top is `(` and a `]` arrives. `"(("` is caught at the end: 2 are left on the stack. `"())"` is caught by the `n == 0`: a `)` arrives with the stack empty.
4. `n - 1` jumps to get to the last one. Enqueuing a million values would cost almost half a trillion jumps in total; with `last`, a million steps.
5. In `(3 + 2) % 4`, box 1. With 4 elements, the queue is full, and line 12 makes `enqueue` return without putting anything in. In a real program, you would have to report that the value hasn't gone in.
6. `void clear(struct stack *p) { while (p->top != NULL) pop(p); }`. Afterward, `p->top` is `NULL` and the stack can be used again.

::::{div}
:class: afondo
7. 14: 1 + 2 = 3, 3 · 4 = 12, 5 + 12 = 17, 17 − 3 = 14. To subtract, the first number that comes off the stack is the one on the right: `int b = stack[--n]; int a = stack[--n];` and then `a - b`, not `b - a`.
8. `const char *s = "Home"; char stack[16]; int n = 0; for (; *s != '\0'; s++) stack[n++] = *s; while (n > 0) putchar(stack[--n]); putchar('\n');`. It prints `emoH`. `putchar`, from `<stdio.h>`, prints a single character.
::::
