---
title: Arrays and pointer arithmetic
subtitle: Many values, one after another
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

In a hotel, the rooms on the third floor go from 301 to 330. If you know where 301 is, you know where 307 is: six doors further on. Nobody needs a map with all thirty rooms. It is enough to know where the hallway starts and that all the rooms are the same width.

## The question

How does a program store many values of the same type, such as the grades of a class? And what does that have to do with the pointers in chapter 6?

## The idea

An **array** is a row of variables of the same type, side by side in memory, with no gaps between them:

```c
int grades[5] = {7, 8, 8, 6, 9};
```

It reserves room for 5 `int`s, 20 bytes in a row. You reach each element by its **index**, which starts at 0: `grades[0]` is the 7 and `grades[4]` is the 9.

And since the elements are side by side and all the same size, the address of any of them can be calculated from the first one. This is **pointer arithmetic**: if `p` points to an `int`, `p + 1` points to the next `int`, 4 bytes further on. That is why, in C, `grades[i]` is exactly the same as `*(grades + i)`.

## Building it

### 1 · The grades of a class

:::{tip} Predict
How far is each grade from the next one? How many passes does the loop make?
:::

```c
#include <stdio.h>

int main(void) {
    int grades[5] = {7, 8, 8, 6, 9};
    int sum = 0;
    for (int i = 0; i < 5; i++)
        sum += grades[i];
    printf("Average: %.1f\n", (double) sum / 5);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/07-arrays-1.json","config":{"etiqueta":"array","idea":"An array is several variables of the same type side by side in memory. The index says which one, and it starts at 0.","titulo":"Five grades in a row"}}
```

In memory, `grades` is a single variable of 20 bytes, and the viewer opens it up into its five elements. Look at their addresses: each one is 4 bytes after the previous one, which is the size of an `int`. The loop goes through the indices from 0 to 4 and adds up to 38. The average is 7.6.

The index goes from 0 to 4, not from 1 to 5. In an array of `n` elements, the last one is `n - 1`. That is why the condition of the loop is `i < 5` and not `i <= 5`: section 4 shows what happens if you go too far.

### 2 · `a[i]` is `*(a + i)`

A pointer can point to an element of an array, and move along it.

:::{tip} Predict
What do lines 6, 7 and 9 print?
:::

```c
#include <stdio.h>

int main(void) {
    int a[3] = {10, 20, 30};
    int *p = a;
    printf("%d\n", *(p + 1));
    printf("%d\n", p[2]);
    p++;
    printf("%d\n", *p);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/07-arrays-2.json","config":{"etiqueta":"pointer arithmetic","idea":"Adding 1 to a pointer takes it to the next element: it moves forward by the size of what it points to.","titulo":"A pointer that goes through an array"}}
```

On line 5, `int *p = a` has no `&`. The name of an array, used in an expression, becomes the address of its first element: `p` points to `a[0]`.

`*(p + 1)` is 20 and `p[2]` is 30. Look at the address in `p` before and after `p++`: it hasn't gone up by 1 but by 4, and now the arrow points to `a[1]`. C multiplies the 1 by the size of what the pointer points to. With a `double *`, `p + 1` would move forward 8 bytes.

The square brackets are just another way of writing it: `p[2]` is `*(p + 2)`, and `a[i]` is `*(a + i)`.

### 3 · An array doesn't fit in a parameter

:::{tip} Predict
`sizeof(grades)` in `main` gives 20. What does `sizeof(v)` give inside `sum`?
:::

```c
#include <stdio.h>

int sum(int v[], int n) {
    printf("%zu\n", sizeof(v));
    int s = 0;
    for (int i = 0; i < n; i++)
        s += v[i];
    return s;
}

int main(void) {
    int grades[5] = {7, 8, 8, 6, 9};
    printf("%zu\n", sizeof(grades));
    printf("%d\n", sum(grades, 5));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/07-arrays-3.json","config":{"etiqueta":"array and function","idea":"When you call a function, an array isn't copied: what is passed is the address of its first element. Inside, the parameter is a pointer.","titulo":"What a function gets"}}
```

Inside `sum`, `sizeof(v)` gives 8: the size of a pointer. Even though the parameter is written `int v[]`, to C it is `int *v`. When you call `sum(grades, 5)`, the array isn't copied whole: the address of `grades[0]` is passed, and the arrow of `v` starts in the frame of `sum` and reaches the frame of `main`.

That is why the function has no way of knowing how many elements the array has, and you have to pass that separately: it is the `n`. GCC knows, and it warns you in amber: `'sizeof' on array function parameter 'v' will return size of 'int *'`.

And that is why a function can change the elements of an array that belongs to its caller, without `&` and without `*`: it has the array's address.

### 4 · Going outside the array

C doesn't check indices. Writing to `a[3]` in an array of 3 elements gives no error: it writes where `a[3]` would be if it existed. And what is there?

:::{tip} Predict
Is `End` printed?
:::

```c
#include <stdio.h>

int main(void) {
    int secret = 42;
    int a[3] = {1, 2, 3};
    a[3] = 0;
    printf("%d %d\n", secret, a[0]);
    printf("End\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/07-arrays-4.json","config":{"etiqueta":"out of range","idea":"C doesn't check that the index is inside the array. Writing outside overwrites whatever is next to it, and here what is there is a trap set by GCC.","titulo":"One element too many"}}
```

Yes, and before it `42 1`: `secret` is still 42, because it comes **before** `a` in memory, not after it, and the write doesn't reach it. The program keeps going as if nothing had happened until the end of `main`, and there it stops with `SIGABRT`. In a terminal you would see:

```text
*** stack smashing detected ***: terminated
Aborted (core dumped)
```

Right after the variables of `main`, GCC has placed a **canary**: a random number that the program saves when it enters the function and checks when it leaves. `a[3]` has landed on top of it and changed it. On the way out, the program sees that the canary isn't the same, understands that someone has written where they shouldn't and aborts itself. It is stack protection (`-fstack-protector-strong`), which Ubuntu's GCC always turns on. Like the canaries in the mines, it doesn't prevent the accident: it warns you that it has happened.

Don't count on it. If the array had been somewhere else, `a[3]` would have overwritten another variable and nothing would have warned you. Going outside an array is **undefined behavior**, and it is behind many of the most serious security flaws in the history of software. It is known as a *buffer overflow*.

::::{div}
:class: afondo
### 5 · Finding it before it happens

GCC has a tool that watches every memory access: **AddressSanitizer**. You turn it on by compiling with `-fsanitize=address`, and the program in section 4 stops on the exact line of the error:

```text
ERROR: AddressSanitizer: stack-buffer-overflow
WRITE of size 4 …
    #0 … in main program.c:6
  This frame has 1 object(s):
    [32, 44) 'a' (line 5) <== Memory access at offset 44 overflows this variable
```

It says what has happened (a write of 4 bytes), where (line 6) and against which variable: `a` takes up bytes 32 to 43 of the frame, and the access lands on 44, right after it. AddressSanitizer puts forbidden zones around each variable and checks every read and every write. The program is slower, about twice as slow, so you use it while you are testing, not in the final program. It comes back in chapter 23.

One curiosity to finish: since `a[i]` is `*(a + i)`, and the order doesn't matter in an addition, `i[a]` is `*(i + a)`, which is the same thing. `2[grades]` compiles and is the same as `grades[2]`. Never write it, but now you know why it works.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Five grades | `int grades[5] = {7, 8, 8, 6, 9};` | `grades = [7, 8, 8, 6, 9]` | `let grades = [7, 8, 8, 6, 9];` |
| Does it know how many elements it has? | No, once you pass it to a function | Yes: `len(grades)` | Yes: `grades.len()` |
| `grades[5]`, one too many | Undefined behavior | `IndexError: list index out of range` | It doesn't compile: `index out of bounds`. If the index is only known at runtime, the program stops with that message |
| All of the same type? | Yes, and side by side in memory | No: a list stores references to objects | Yes, and side by side in memory |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. Rust stores arrays the same way C does, but it checks every index. Python doesn't even store the numbers side by side: its list is a row of references, each one to an object somewhere else.
:::

## Connections

- Vectors in the [R](https://r.antonychanes.com/en/) and [MATLAB](https://matlab.antonychanes.com) (in Spanish) books start at 1, not at 0. In C, the index is a distance from the beginning: the first element is at distance 0.
- Text in C is an array of `char`, with one detail that changes everything: chapter 8.

## What is still missing

If text is an array of `char`, and a function that gets an array doesn't know how many elements it has, how does `printf("%s", name)` know where the name ends? Nobody passes it the length. The answer is a byte that is zero, at the end of the text. Chapter 8.

## Exercises

1. **The highest.** Write a loop that finds the highest grade in `int grades[5] = {7, 8, 8, 6, 9};`.

2. **Backward.** Print the grades from last to first.

3. **How many elements?** `double prices[] = {1.5, 2.25, 0.8, 3.0};` doesn't give the size: C counts it. What are `sizeof(prices)` and `sizeof(prices) / sizeof(prices[0])`?

4. **Pointers that move.** `int a[4] = {5, 10, 15, 20}; int *p = a + 3;` What are `*p`, `*(p - 2)` and `p - a`?

5. **A function that changes an array.** Write `void double_all(int v[], int n)`, which multiplies each element by 2. Use it with `{1, 2, 3}` from `main`. Do you need `&` or `*`?

6. **Not initialized.** What is each element of `int a[5] = {1, 2};`? What about `int b[5] = {0};`?

::::{div}
:class: afondo
7. **AddressSanitizer.** Compile the program in section 4 with `gcc -fsanitize=address -g program.c` and run it. On which line does it say the error is?

8. **The distance between two pointers.** In `double d[10];`, what is `&d[7] - &d[2]`? And how many bytes are there between those two addresses?
::::

## Answers

1. `int max = grades[0]; for (int i = 1; i < 5; i++) if (grades[i] > max) max = grades[i];` leaves 9 in `max`. Starting with the first element, and not with 0, makes it work with negative grades too.
2. `for (int i = 4; i >= 0; i--) printf("%d ", grades[i]);` prints `9 6 8 8 7`.
3. `sizeof(prices)` is 32, four `double`s of 8 bytes, and `sizeof(prices) / sizeof(prices[0])` is 4: that is how you count the elements of an array. It only works where the array is declared, not inside a function that receives it.
4. `*p` is 20, `*(p - 2)` is 10 and `p - a` is 3. Subtracting two pointers to the same array gives the distance in elements, not in bytes.
5. `void double_all(int v[], int n) { for (int i = 0; i < n; i++) v[i] *= 2; }`, and in `main`, `double_all(a, 3);`. You need neither `&` nor `*`: the name of the array is already the address of its first element. The array ends up as `{2, 4, 6}`.
6. `a` is `{1, 2, 0, 0, 0}`: if you give fewer values than elements, the rest are filled with zeros. That is why `int b[5] = {0};` is the way to set a whole array to zero.

::::{div}
:class: afondo
7. On line 6, `a[3] = 0;`: `stack-buffer-overflow`, `WRITE of size 4`, and the variable that overflows is `a`. The program stops right then, before it gets to the `printf`.
8. `&d[7] - &d[2]` is 5, in elements. Between the two addresses there are 5 · 8 = 40 bytes.
::::
