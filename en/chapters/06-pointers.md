---
title: Addresses and pointers
subtitle: A variable that stores where another one is
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

You ask a friend to water your plants while you are away on a trip. You can give him a photo of your plants: it will tell him what they look like, but if he waters them, he'll be watering the photo. Or you can give him your address: 12 Main Street, third floor. With the address he can go to your place and water the real plants.

In chapter 5, `double_it` got a photo: a copy of the value. This chapter is about passing addresses.

## The question

If every variable has an address, can a program store that address in another variable? And use it to read or change the first variable from somewhere else, for example from another function?

## The idea

A **pointer** is a variable that stores a memory address. Two operators are all you need to work with them:

- `&x` is the address of `x`. You read it as “the address of `x`”.
- `*p` is what is at the address stored in `p`. You read it as “what `p` points to”.

A pointer has a type too: `int *p` is a pointer to an `int`. The type says what is at the other end of the address, and how many bytes have to be read there.

## Building it

### 1 · An address in a variable

:::{tip} Predict
`p` stores the address of `age`. If line 7 changes `*p`, which variable changes?
:::

```c
#include <stdio.h>

int main(void) {
    int age = 17;
    int *p = &age;
    printf("%d\n", *p);
    *p = 18;
    printf("%d\n", age);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/06-punteros-1.json","config":{"etiqueta":"& and *","idea":"A pointer is a variable whose value is an address. With * you get to what is at that address, to read it or to change it.","titulo":"An arrow on the stack"}}
```

On line 5, `p` gets the address of `age`, and the viewer draws the arrow: `p → age`. Notice that `p` is a variable like any other, with its spot and its 8 bytes: what it stores is a number, the address of `age`, with its bytes backward, like any integer.

On line 7, `*p = 18` doesn't touch `p`: it goes to the address stored in `p` and writes an 18 there. That is the address of `age`, so `age` changes. Reading `*p` and reading `age` is reading the same memory.

The `*` plays two roles, and it pays not to mix them up. In a declaration, `int *p`, it says that `p` is a pointer. In an expression, `*p`, it follows the arrow.

### 2 · A function that changes its caller's variables

Now you can write the function that was impossible in chapter 5: one that swaps two variables of `main`.

:::{tip} Predict
Inside `swap`, where are `a` and `b`? And where are the numbers that change?
:::

```c
#include <stdio.h>

void swap(int *a, int *b) {
    int t = *a;
    *a = *b;
    *b = t;
}

int main(void) {
    int x = 3;
    int y = 8;
    swap(&x, &y);
    printf("%d %d\n", x, y);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/06-punteros-2.json","config":{"etiqueta":"pass by address","idea":"The function still gets copies, but they are copies of addresses. With an address you can reach a variable that lives in another function's frame.","titulo":"Swapping two variables"}}
```

`a` and `b` are in the frame of `swap`, like any parameter, and they are copies. But they are copies of **addresses**: their arrows start in the frame of `swap` and reach `x` and `y`, below, in the frame of `main`. Lines 5 and 6 change `x` and `y` without `swap` even knowing what they are called.

C still passes everything by value, as chapter 5 said. What changes is the value that is passed: an address. It is what `scanf("%d", &n)` does to store in `n` a number typed by the user: it needs to know where `n` is.

### 3 · Returning more than one result

A function can only give back one value with `return`. With pointers it can leave more results, each one in a variable that belongs to its caller.

:::{tip} Predict
`c` and `r` have no value before `divide` is called. Who gives them one?
:::

```c
#include <stdio.h>

void divide(int a, int b, int *quotient, int *remainder) {
    *quotient = a / b;
    *remainder = a % b;
}

int main(void) {
    int c;
    int r;
    divide(17, 5, &c, &r);
    printf("17 = 5 · %d + %d\n", c, r);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/06-punteros-3.json","config":{"etiqueta":"several results","idea":"The caller supplies the boxes; the function, with their addresses, fills them.","titulo":"Quotient and remainder"}}
```

`main` declares `c` and `r` without giving them a value: their bytes are garbage. `divide` gets their addresses and writes the 3 and the 2 there. It is a pattern you'll see all over the C library: the function gets the address where it has to leave the result.

### 4 · `NULL`: the address of nowhere

Sometimes a pointer doesn't point to anything yet. That is what `NULL` is for, an address that never belongs to a variable: it is 0. C23 also adds `nullptr`, with the same role and a type of its own.

:::{tip} Predict
Is `After` printed?
:::

```c
#include <stdio.h>

int main(void) {
    int *p = NULL;
    printf("Before\n");
    printf("%d\n", *p);
    printf("After\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/06-punteros-4.json","config":{"etiqueta":"NULL","idea":"Following the arrow of a NULL pointer means going to address 0, which belongs to nobody. The system stops the program.","titulo":"Following an arrow that leads nowhere"}}
```

No. `*p` tries to read 4 bytes at address 0, and that area of memory doesn't belong to the program. The processor won't let it be read, and the system stops the program with `SIGSEGV`, the **segmentation fault**. In a terminal you would see `Segmentation fault (core dumped)`.

GCC didn't warn you: with `-Wall -Wextra` it doesn't follow the values of pointers. That is why, before you follow an arrow that could be `NULL`, you check it: `if (p != NULL)`. Following a null pointer is the most common mistake in C, and it has a name: **dereferencing a null pointer**.

::::{div}
:class: afondo
### 5 · Pointers to pointers, and how much room an address takes up

A pointer is a variable, so it has an address, and that address can be stored in another pointer: `int **pp` is a pointer to a pointer to `int`.

:::{tip} Predict
`**ppx = 7`: which variable changes? How much room do `px` and `ppx` take up?
:::

```c
#include <stdio.h>

int main(void) {
    int x = 5;
    int *px = &x;
    int **ppx = &px;
    **ppx = 7;
    printf("%d %zu %zu\n", x, sizeof(px), sizeof(ppx));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/06-punteros-5.json","config":{"etiqueta":"pointer to pointer","idea":"Each * follows one arrow. With two, you get to the end of a chain of two arrows.","titulo":"Two arrows in a row"}}
```

`**ppx` follows two arrows: from `ppx` to `px`, and from `px` to `x`. It changes `x`, which becomes 7. And both pointers take up 8 bytes, whatever they point to: on x86-64 an address is 64 bits. What changes with the type is what is at the other end.

This is useful, for example, when a function has to change **where** one of its caller's pointers points, just as an `int *` is useful for changing an `int`. You'll see it with the linked lists in chapter 11.

One last trap. A function must not return the address of one of its own variables:

```c
int *bad(void) {
    int local = 42;
    return &local;
}
```

When `bad` ends, its frame disappears, and `local` with it: the address would point to a piece of the stack that the next call is going to reuse, as in chapter 5. GCC detects it and warns you: `function returns address of local variable`. And it does something else: with GCC 15, `bad()` returns `NULL` instead of that address, so that the error shows up as soon as you use it, and not later and in some mysterious way.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Swapping in a function | `swap(&x, &y)` with `int *` | You can't: you return both, `x, y = y, x` | `std::mem::swap(&mut x, &mut y)` |
| Seeing an address | `printf("%p", (void *) &x)` | `id(x)`, which in CPython is the object's address | `println!("{:p}", &x)` |
| The address “of nowhere” | `NULL`, and following it stops the program | `None`, which isn't an address | It doesn't exist: an `Option` that you have to look at before you use it |
| Returning the address of a local variable | It compiles with a warning | Impossible: there are no addresses | It doesn't compile: the reference would outlive the variable |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. In Python everything is a reference to an object, but there is no `&` operator and you can't follow an address by hand. Rust has references, `&x` and `&mut x`, and its compiler checks that they never point to something that no longer exists.
:::

## Connections

- In the [Python book](https://python.antonychanes.com/en/), two names can refer to the same list, and changing it through one changes what the other one sees. It is the same idea, without visible arrows.
- An array and a pointer to its first element are so alike that C blurs the line between them on purpose: chapter 7.

## What is still missing

A pointer points to one variable. But a grade sheet has the grades of a whole class, twenty-five numbers of the same type, one after another. Can a pointer go through them? If `p` points to the first grade, what is `p + 1`? In C, the answer to that question explains what an array is. Chapter 7.

## Exercises

1. **Adding through a pointer.** What does this piece of code print?

   ```c
   int a = 1;
   int *p = &a;
   *p += 10;
   printf("%d\n", a);
   ```

2. **Increment.** Write `void increment(int *n)`, which adds 1 to the variable it is given. Use it with a variable of `main`.

3. **Minimum and maximum.** Write `void minmax(int a, int b, int *min, int *max)`. Try it with 9 and 4.

4. **A function that does nothing.** This function wants to set a variable of its caller to zero. Does it succeed? What does GCC say? Fix it.

   ```c
   void set_to_zero(int *p) {
       p = 0;
   }
   ```

5. **Two arrows, one variable.** `int x = 1; int *p = &x; int *q = &x; *p = 5;` What is `*q`?

6. **A misleading asterisk.** In `int* a, b;`, what type is `b`? Check it with `sizeof(a)` and `sizeof(b)`.

::::{div}
:class: afondo
7. **The `bad` function.** Compile a program that calls the `bad` function from section 5 and prints the pointer it returns with `printf("%p\n", (void *) bad());`. What does GCC say? What does it print?

8. **Changing where it points.** Write `void point_to(int **pp, int *target)`, which makes its caller's pointer point to `target`. Try it with an `int *p` that starts out pointing to a variable `a` and ends up pointing to another one, `b`.
::::

## Answers

1. `11`. `*p` is `a`, so `*p += 10` is `a = a + 10`.
2. `void increment(int *n) { *n = *n + 1; }`, and in `main`, `increment(&v);`. `(*n)++` works too, with parentheses: `*n++` would be something else, moving the pointer forward, because `++` goes before `*`.
3. `void minmax(int a, int b, int *min, int *max) { if (a < b) { *min = a; *max = b; } else { *min = b; *max = a; } }`. With 9 and 4 it leaves 4 in `min` and 9 in `max`.
4. It doesn't succeed: `p = 0` changes the parameter `p`, the copy of the address, and turns it into a null pointer. The caller's variable isn't touched. GCC warns you: `parameter 'p' set but not used`. The fix is `*p = 0;`.
5. `5`. `p` and `q` store the same address, that of `x`. Changing `*p` is changing `x`, and reading `*q` is reading `x`.
6. `b` is an `int`, not a pointer: `sizeof(a)` is 8 and `sizeof(b)` is 4. The `*` goes with the name, not with the type. That is why people usually write `int *a, b;`, or better still, one declaration per line.

::::{div}
:class: afondo
7. GCC warns you: `function returns address of local variable`. When you run it, it prints `(nil)`, the way `printf` prints a null pointer: GCC 15 has replaced the `return &local` with a `return NULL`.
8. `void point_to(int **pp, int *target) { *pp = target; }`, and in `main`, `point_to(&p, &b);`. `*pp` is the pointer `p` of `main`, and it is given another address. To change an `int` you need an `int *`; to change an `int *`, you need an `int **`.
::::
