---
title: malloc, realloc and free
subtitle: Memory you ask for and give back
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

If you go to a restaurant without a reservation, you sit where there is room and, when you leave, the table is free again by itself. A company dinner is different: you call, ask for a table for twelve and they tell you which one is yours. It is yours from the moment you ask for it until you tell them you are leaving it, even if hours go by.

If you never tell them, the table stays reserved forever, and nobody else sits down. And if you come back when you have already left it, you may find other people having dinner there.

## The question

The variables on the stack have a size that is decided when you write the program, and they disappear when their function ends. How do you store as much data as the user says when the program runs? And how do you create something in a function that still exists when the function has already ended?

## The idea

Besides the stack, the program has the **heap**: memory that you ask for while the program is working and that lasts until you give it back.

- `malloc(n)`, from `<stdlib.h>`, **allocates** `n` bytes on the heap: it reserves them for you and returns the address of the first one. It is the table for twelve. If there is no room, it returns `NULL`.
- `free(p)` gives that block back. It is telling them that you are leaving.

Between the two, the block belongs to the program, whether or not the function that asked for it is still running. Nobody frees it for you: if the program doesn't call `free`, the block stays allocated until the program ends.

## Building it

### 1 · Asking the heap for bytes

:::{tip} Predict
How many bytes does line 5 ask for? Where do they appear in the viewer?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *grades = malloc(3 * sizeof(int));
    if (grades == NULL)
        return 1;
    grades[0] = 7;
    grades[1] = 9;
    grades[2] = 6;
    printf("%d %d %d\n", grades[0], grades[1], grades[2]);
    free(grades);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/10-malloc-1.json","config":{"etiqueta":"malloc","idea":"malloc allocates a block on the heap and returns its address. The block belongs to the program until free gives it back.","titulo":"A block on the heap"}}
```

`3 * sizeof(int)` is 12 bytes. In the viewer, below the stack, the **Heap** section appears with a block of 12 bytes, at an address that starts with `0x5555…`, very far from the stack, which is at `0x7fff…`. `grades` is the only variable in `main`: a pointer of 8 bytes, and its arrow leads to the block.

`malloc` doesn't know what you want the bytes for: it returns a `void *`, an address with no type, and C converts it to `int *` by itself when it stores it in `grades`. From there on, `grades[0]`, `grades[1]` and `grades[2]` work as in an array from chapter 7.

Line 6 checks whether `malloc` has returned `NULL`. On a computer with memory to spare it almost never happens, but if it does and you don't check, the program writes to address 0, and chapter 6 has already shown you how that ends.

Line 12 gives the block back: in the viewer it ends up crossed out, **freed**. `grades` still stores its address, but it can no longer be used.

### 2 · As many as the user says

Now the size is decided by whoever runs the program, and the block is created by a function.

:::{tip} Predict
The user types 4. `squares` ends on line 10 and its frame disappears. What happens to the block it asked for?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int *squares(int n) {
    int *v = malloc(n * sizeof(int));
    if (v == NULL)
        return NULL;
    for (int i = 0; i < n; i++)
        v[i] = (i + 1) * (i + 1);
    return v;
}

int main(void) {
    int n;
    printf("How many? ");
    if (scanf("%d", &n) != 1 || n <= 0)
        return 1;
    int *c = squares(n);
    if (c == NULL)
        return 1;
    printf("The last one is %d\n", c[n - 1]);
    free(c);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/10-malloc-2.json","config":{"etiqueta":"beyond the function","idea":"A block on the heap doesn't belong to any function: it outlives the frame that asked for it, and its address can be returned.","titulo":"A block that survives"}}
```

`scanf("%d", &n)` reads an integer from what the user types and stores it in `n`, through its address. It returns how many values it has read: if it isn't 1, the user hasn't typed a number. In the viewer's terminal, what the user types appears in yellow.

`squares` asks for 16 bytes, 4 integers, and fills them with 1, 4, 9 and 16. When it returns, its frame disappears, and `v` with it. But the block wasn't in the frame: it is still on the heap, and its address has traveled in the `return` to `c`.

Compare it with the `bad` function in chapter 6, which returned the address of one of its own variables: once it had returned, that address no longer belonged to anyone. With `malloc` you can do it, because the block only dies with `free`. And that is the price: someone has to remember to call `free`. Here it is `main`, on line 22.

### 3 · Growing

`realloc(p, n)` changes the size of the block that `p` points to and keeps what was inside. If there is free room after the block, it makes it longer where it is. If not, it allocates another block, copies the bytes and frees the old one.

:::{tip} Predict
`v` has room for 2 integers, and right after it is the block of `other`. Where does `v` end up after line 11?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *v = malloc(2 * sizeof(int));
    int *other = malloc(sizeof(int));
    if (v == NULL || other == NULL)
        return 1;
    v[0] = 10;
    v[1] = 20;
    int *bigger = realloc(v, 8 * sizeof(int));
    if (bigger == NULL)
        return 1;
    v = bigger;
    v[7] = 80;
    printf("%d %d %d\n", v[0], v[1], v[7]);
    free(v);
    free(other);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/10-malloc-3.json","config":{"etiqueta":"realloc","idea":"realloc makes a block bigger. If it doesn't fit where it is, it copies it somewhere else and frees the old one: the address changes.","titulo":"A block that moves"}}
```

The block of `v` can't grow where it is, because the block of `other` is in its way. `realloc` allocates a new one of 32 bytes, copies the 10 and the 20 and frees the old one, which ends up crossed out. At that moment, `v` still points to the old block: its arrow says “freed”. That is why the result is stored first in `bigger`, and line 14 passes it on to `v`.

Why not just `v = realloc(v, …)`? Because if `realloc` can't find room, it returns `NULL` and leaves the old block as it was. With `v = realloc(v, …)`, `v` would become `NULL`, and the address of the old block, with its data, would be lost.

Any other pointer that stored the old address is left pointing to a freed block. After a `realloc`, the only address that counts is the one it returns.

### 4 · Blocks that nobody frees

:::{tip} Predict
`greet` asks for 16 bytes every time it is called, and it doesn't give them back. What is left on the heap when `main` ends?
:::

```c
#include <stdio.h>
#include <stdlib.h>

void greet(const char *name) {
    char *text = malloc(16);
    if (text == NULL)
        return;
    snprintf(text, 16, "Hello, %s", name);
    printf("%s\n", text);
}

int main(void) {
    greet("Ana");
    greet("Biel");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/10-malloc-4.json","config":{"etiqueta":"leak","idea":"A block that nobody points to anymore is still allocated, but it can no longer be freed: it is a memory leak.","titulo":"Two lost blocks"}}
```

While `greet` is working, `text` points to its block, and the viewer shows what it stores: `Hello, Ana`. When it returns, `text` disappears with the frame, and there is nobody left who knows where the block is. The viewer marks it as **lost**. Now it is just 16 bytes without an owner: without the address, nobody can read them or free them.

It is a **memory leak**. When the program ends, the system takes back all its memory, so nothing serious happens here: two blocks of 16 bytes. But a server that loses one block per request and has been on for weeks keeps using up memory until the system stops it.

The rule is that every `malloc` has its `free`, and that it is clear who does it. Here, `free(text);` at the end of `greet` would have been enough.

### 5 · A dangling pointer

After `free`, the pointer still stores the address. It is called a **dangling pointer**: it points to a place that no longer belongs to the program.

:::{tip} Predict
`p` and `q` ask for 4 bytes each, at different moments. Line 14 reads `*p` after the block has been freed. What does it print?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *p = malloc(sizeof(int));
    if (p == NULL)
        return 1;
    *p = 42;
    free(p);
    int *q = malloc(sizeof(int));
    if (q == NULL)
        return 1;
    *q = 5;
    printf("%d\n", *p);
    free(q);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/10-malloc-5.json","config":{"etiqueta":"dangling","idea":"A freed block can be allocated again. A pointer that kept its address sees the new owner's data.","titulo":"Reading what is no longer yours"}}
```

It prints `5`, not `42`. When `q` asks for 4 bytes, the heap gives it the very spot that `p` has just freed: the same address. Now `p` and `q` point to the same block, and `*q = 5` changes what you read through `p`. It is the table you come back to when other people are already having dinner there.

Here you get a harmless number, but in a big program the new owner can be anything: another card, a string, the heap's own internal data. Writing through a dangling pointer corrupts data that has nothing to do with it, and the failure appears much later, far from the line that is to blame.

GCC sees it coming this time: `pointer 'p' may be used after 'free'`. But it only warns you when the `free` and the use are close together, in the same function. The habit that protects you is setting the pointer to `NULL` right after freeing it: `free(p); p = NULL;`. That way, a later use stops the program with `SIGSEGV` instead of silently reading garbage.

::::{div}
:class: afondo
### 6 · Freeing twice

And what if you give the same table back twice?

:::{tip} Predict
Does the program get to print `Freed twice`?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *p = malloc(sizeof(int));
    if (p == NULL)
        return 1;
    *p = 42;
    free(p);
    printf("Freed once\n");
    free(p);
    printf("Freed twice\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/10-malloc-6.json","config":{"etiqueta":"double free","idea":"Freeing the same block twice corrupts the heap's internal lists. The C library detects it and stops the program.","titulo":"The same free, twice"}}
```

It doesn't. The heap keeps the free blocks in lists, and a block that goes into the same list twice leaves everything in a tangle: two `malloc` calls in a row could get the same address. The Linux C library, glibc, checks for this case and stops the program: it prints `free(): double free detected in tcache 2` and aborts with `SIGABRT`. `tcache` is the name of one of those lists.

It doesn't always detect it. To hunt down these mistakes, and dangling pointers, and leaks, there is **AddressSanitizer**, the same one as in chapter 7. Compiled with `-fsanitize=address`, the program in section 5 stops on line 14 with `heap-use-after-free`: a read of 4 bytes from a block that has already been freed. And the one in section 4, when it ends, reports the leak: `32 byte(s) leaked in 2 allocation(s)`, 32 bytes lost in 2 blocks, with the line of each `malloc`. Chapter 23 uses it in depth.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Asking for memory | `malloc(n)` | When you create any object, without asking | `Box::new(x)`, `Vec::new()` |
| Giving it back | `free(p)`, by hand | Automatic, when nobody uses the object | Automatic, when its owner goes out of scope |
| Growing | `realloc` | `my_list.append(x)` | `v.push(x)` |
| Using it after freeing it | It compiles, and reads whatever is there | It can't happen | It doesn't compile |
| Forgetting to free it | A leak | It can't happen with single objects | Only if you ask for it, with `Box::leak`, or if two `Rc`, pointers with a counter, point to each other |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. In Python, an object that no longer has any names pointing to it is freed right then. In Rust, `drop(b)` frees the box, and using `b` afterward is error `E0382`: the compiler does the bookkeeping that in C is done by the programmer.
:::

## Connections

- [Chapter 21 of the Julia book](https://julia.antonychanes.com/capitulos/memoria) (in Spanish) looks at memory from above: when two names are the same object and when there is a copy.
- The project in chapter 27 writes a `malloc` of its own: a heap with its list of free blocks, like glibc's `tcache`.

## What is still missing

`realloc` makes a row grow, but to add a value in the middle you have to move everything after it, and when the block moves, all of it is copied. What if each value had a little block of its own and stored the address of the next one? Adding anywhere would mean changing two arrows. That is Part III, and it starts in chapter 11: linked lists.

## Exercises

1. **Counting bytes.** How many bytes does `malloc(10 * sizeof(double))` ask for? And `malloc(10 * sizeof(struct student))`, with the 24-byte card from chapter 9?

2. **Starting at zero.** `calloc(n, size)` allocates `n` elements of `size` bytes and sets them to 0. Ask for 5 integers with `calloc` and print them.

3. **Copying a string.** Write `char *copy(const char *s)`, which allocates exactly the room it needs with `malloc` and copies `s` into it. Why do you have to ask for `strlen(s) + 1` bytes?

4. **The `return` that loses memory.** In the program in section 3, if `realloc` returns `NULL`, line 13 does `return 1`. Which blocks are left without being freed? How would you fix it?

5. **Freeing nothing.** What does `free(NULL)` do? Try it.

6. **A leak in a loop.** A loop of 1000 passes calls `malloc(100)` on each pass and never calls `free`. How many bytes has it asked for and not given back when it ends?

::::{div}
:class: afondo
7. **The leak, with AddressSanitizer.** Compile the program in section 4 with `gcc -fsanitize=address -g` and run it. What does it say at the end? Add the missing `free` and try again.

8. **The dangling pointer, with AddressSanitizer.** Compile the program in section 5 the same way. On which line does it stop, and what does it say has happened? Does it print the `5`?
::::

## Answers

1. 80 bytes: a `double` takes up 8. And 240, ten cards of 24.
2. `int *v = calloc(5, sizeof(int));` and a loop with `printf("%d ", v[i]);` print `0 0 0 0 0`. With `malloc`, the contents aren't guaranteed: you have to give them a value before you read them. At the end, `free(v);`.
3. `char *copy(const char *s) { char *c = malloc(strlen(s) + 1); if (c != NULL) strcpy(c, s); return c; }`. `strlen` doesn't count the final zero, and `strcpy` copies it: without the `+ 1`, the zero would be written outside the block. Whoever calls `copy` has to free what it returns.
4. Two are left: the one for `v`, which `realloc` leaves as it was when it fails, and the one for `other`. The fix: `if (bigger == NULL) { free(v); free(other); return 1; }`. When the program ends, the system would take the memory back anyway, but in a function that isn't `main` it would be a real leak.
5. Nothing: the C standard says that `free(NULL)` does nothing. That is why, after `free(p); p = NULL;`, a second `free(p)` does no harm anymore.
6. 100,000 bytes, a thousand blocks of 100. And the heap uses a little more per block, for its own bookkeeping.

::::{div}
:class: afondo
7. When the program ends, LeakSanitizer, the part of AddressSanitizer that looks for leaks, prints two `Direct leak of 16 byte(s) in 1 object(s)`, one for each call, and the summary `SUMMARY: AddressSanitizer: 32 byte(s) leaked in 2 allocation(s)`. With `free(text);` at the end of `greet`, it says nothing.
8. It stops on line 14, with `ERROR: AddressSanitizer: heap-use-after-free` and `READ of size 4`: it reads 4 bytes from a freed block. It shows where the block was freed (`freed by thread T0 here`) and where it was allocated (`previously allocated by thread T0 here`). It doesn't get to print the `5`: AddressSanitizer doesn't reuse freed blocks right away, precisely so that these mistakes show up.
::::
