---
title: Functions and the stack
subtitle: One frame for each call
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

A recipe for lasagna says, in step 4: “make a béchamel (see page 12).” You put your finger on the lasagna page, go to page 12, make the béchamel and go back to where your finger was. If page 12 said “make a roux (see page 30),” you would put another finger there, and when the roux was finished you would go back to the béchamel, and then to the lasagna. The fingers stack up, and they come off in the reverse order.

The béchamel is written once, on page 12, and it works for the lasagna, for the croquettes and for the cauliflower gratin.

## The question

How do you write a piece of a program once and use it many times, with different data? And when it finishes, how does the program know where it has to go back to?

## The idea

A **function** is a piece of code with a name. It takes some data, the **parameters**, and gives back a result with `return`.

```c
double average(double a, double b, double c) {
    return (a + b + c) / 3;
}
```

The first line gives the type it returns, `double`, the name, `average`, and the parameters with their types. To use it you **call** it: `average(7, 8, 8)`.

Each call creates a new **frame** on the stack, on top of the ones already there. Its parameters and its variables live in it, with their own addresses. When the function ends, its frame disappears, and the program goes back to exactly the point it was called from. The stack is the fingers in the recipe: the last frame you put on is the first one you take off.

## Building it

### 1 · A function

:::{tip} Predict
When the program is inside `average`, how many frames will there be on the stack? Where will `a`, `b` and `c` be?
:::

```c
#include <stdio.h>

double average(double a, double b, double c) {
    return (a + b + c) / 3;
}

int main(void) {
    double m = average(7, 8, 8);
    printf("%.2f\n", m);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/05-funciones-1.json","config":{"etiqueta":"call and return","idea":"Calling a function puts its frame on top of the stack, with its parameters. Its return hands the result to whoever called it, and the frame disappears.","titulo":"The average, as a function"}}
```

The program starts at `main`, even though `average` is written before it. On line 8, the call puts a new frame on top, the one for `average`, with `a`, `b` and `c` already filled in: 7, 8 and 8, converted to `double` because that is how the parameters are declared. The frame of `main` is still below, in gray, waiting on line 8.

The `return` calculates 7.666… and the frame of `average` disappears. The arrow goes back to line 8, which finishes what it was doing: storing that value in `m`.

### 2 · What gets passed is a copy

:::{tip} Predict
`double_it` multiplies its parameter by 2. What is `n` after you call it?
:::

```c
#include <stdio.h>

void double_it(int x) {
    x = x * 2;
}

int main(void) {
    int n = 5;
    double_it(n);
    printf("%d\n", n);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/05-funciones-2.json","config":{"etiqueta":"pass by value","idea":"A parameter is a new variable, in the function's frame, that starts with a copy of the value. Changing it doesn't change the original.","titulo":"A copy"}}
```

It is still 5. Look at the addresses: `x` isn't where `n` is. When it calls `double_it(n)`, C copies the **value** of `n`, a 5, into a new variable, `x`, in the frame of `double_it`. `x` becomes 10, but it is another box. When `double_it` ends, its frame disappears with its 10 inside.

`void` means that the function doesn't return anything. It does something, or at least tries to, and goes back.

In C, parameters are **always** passed like this, by value. For a function to change one of its caller's variables, you have to pass it something else: the variable's address. That is chapter 6.

### 3 · Functions that call functions

A function can call another one, and the stack grows by one more frame.

:::{tip} Predict
What is the largest number of frames the stack gets to have?
:::

```c
#include <stdio.h>

int maximum(int a, int b) {
    if (a > b)
        return a;
    return b;
}

int maximum3(int a, int b, int c) {
    return maximum(maximum(a, b), c);
}

int main(void) {
    int m = maximum3(4, 9, 6);
    printf("%d\n", m);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/05-funciones-3.json","config":{"etiqueta":"several frames","idea":"Each call stacks its frame on top of its caller's. Two functions can have variables with the same name: each one lives in its own frame.","titulo":"The biggest of three"}}
```

Three: `main`, `maximum3` and `maximum`. `maximum` is called twice, once for `maximum(4, 9)` and once for `maximum(9, 6)`, and each time it has a new frame. Look at the addresses: the second frame takes up exactly the same spot as the first. When a function ends, its piece of the stack is free, and the next call uses it again.

Notice the names. `maximum3` has an `a` and `maximum` has another `a`, each in its own frame and with its own address. They don't get mixed up: a variable only exists inside its function. That is why you can choose the names of your parameters without checking which names there are in the rest of the program.

And a `return` leaves the function right then and there. In `maximum(4, 9)`, since 4 isn't greater than 9, the arrow skips the first `return` and gets to the second one.

### 4 · Declare it before you use it

GCC reads the file from top to bottom. If `main` calls a function that is written further down, when GCC gets to the call it still knows nothing about it.

```c
#include <stdio.h>

int main(void) {
    printf("%d\n", square(7));
    return 0;
}

int square(int x) {
    return x * x;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/05-funciones-4.json","config":{"etiqueta":"prototype","idea":"To call a function, GCC needs to have seen it before, or at least its prototype.","titulo":"A function that comes too late"}}
```

It is the same error as in chapter 1 with `printf`: `implicit declaration of function 'square'`. There are two ways to fix it. One is to write `square` before `main`. The other is to put its **prototype** at the top, the first line of the function with a semicolon:

```c
int square(int x);
```

With the prototype, GCC already knows what it needs for the call: what the function takes and what it returns. The body can come later, or in another file. That is what `#include <stdio.h>` does: it brings in the prototypes of `printf` and its companions.

### 5 · A function that calls itself

The factorial of 4 is 4 · 3 · 2 · 1 = 24. And it is also 4 · 3!, and 3! is 3 · 2!, and so on down to 1! = 1. A function can follow that definition to the letter: call itself with a smaller number, until it reaches a case that is solved without calling anyone. That is **recursion**.

:::{tip} Predict
How many frames of `factorial` are there on the stack at the same time, at most? And in what order do they disappear?
:::

```c
#include <stdio.h>

int factorial(int n) {
    if (n <= 1)
        return 1;
    return n * factorial(n - 1);
}

int main(void) {
    printf("%d\n", factorial(4));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/05-funciones-5.json","config":{"etiqueta":"recursion","idea":"Each call to factorial has its own frame and its own n. The frames stack up until the base case, and then they are removed from the top down.","titulo":"The factorial of 4"}}
```

Four frames of `factorial` at once, each with its own `n`: 4, 3, 2 and 1. The one with `n` = 1 is the **base case**: it returns 1 without calling anyone. Then the stack starts to unwind from the top. The frame with `n` = 2 gets the 1 and returns 2; the one with `n` = 3 gets the 2 and returns 6; the one with `n` = 4 gets the 6 and returns 24.

Each frame waits on line 6, halfway through its multiplication, for the one above to hand it its part. Without the stack, recursion couldn't work: each call needs its own `n` and its own place to go back to.

::::{div}
:class: afondo
### 6 · The stack on the inside

Look at the addresses of the four `n` variables in section 5. Each new frame is **lower** than the previous one, always 32 bytes lower. On x86-64, the stack grows toward the small addresses: it starts near the end of the program's memory area and moves down with each call.

There are more things in each frame than the viewer shows. When a function is called, the processor saves the **return address** on the stack: the instruction in the caller where the program has to pick up again. With `-O0`, GCC also saves the beginning of the previous frame, so that its variables can be found, and it reserves room for the function's own variables, rounding the size so that the frame stays aligned. Those 32 bytes are the size of each frame of `factorial`, including its return address.

And what if a recursion never gets to its base case?

```c
int no_end(int n) {
    return no_end(n + 1) + 1;
}
```

Each call stacks one more frame, and the stack isn't infinite. On Linux, `ulimit -s` tells you the maximum size, in kilobytes: almost always 8192, that is, 8 MB. It isn't fixed: on the GitHub servers where the Spanish edition of this book is checked, it is twice that. When it runs out, the next frame lands in memory that doesn't belong to the stack, and the program stops with the signal `SIGSEGV`: a **stack overflow**, the one that the programming Q&A website is named after. GCC sees it coming and warns you when you compile: `infinite recursion detected`.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Defining | `int square(int x) { return x * x; }` | `def square(x): return x * x` | `fn square(x: i32) -> i32 { x * x }` |
| The types | Required | Optional, and not checked when the program runs | Required |
| Using it before writing it? | Only with a prototype | Yes, if it already exists when it is called | Yes, without prototypes |
| Recursion with no end | `SIGSEGV`: the stack runs out | `RecursionError` at around 1000 calls | The program stops: `has overflowed its stack` |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. In Rust, the last value of a block, without a semicolon, is what the function returns. Python puts a limit on recursion so that the error is its own, and not the system's.
:::

## Connections

- The stack of frames is the same as in the other books in the collection: in the [Python book](https://python.antonychanes.com/en/), each call has its frame too. What C also shows you is the addresses.
- Recursion comes back in chapter 13 with binary trees, where it is the natural way to go through them.

## What is still missing

`double_it` couldn't change `n`, because it got a copy. But a function that sorts a list or fills out a form has to change things that belong to its caller. If every variable has an address, and that address is a number, can you pass the address instead of the value? And what can a function do with the address of a variable that isn't its own? It is the central idea of C: pointers. Chapter 6.

## Exercises

1. **The cube.** Write `int cube(int x)` and use it to print the cube of 3.

2. **Another copy.** What does this program print, with `#include <stdio.h>` on the first line?

   ```c
   void change(int a) {
       a = 10;
   }

   int main(void) {
       int a = 1;
       change(a);
       printf("%d\n", a);
       return 0;
   }
   ```

3. **Even.** Write `bool is_even(int n)` and check what it returns with 7 and with −4.

4. **The sign.** Write `int sign(int n)`, which returns −1 if `n` is negative, 0 if it is 0 and 1 if it is positive. Use several `return` statements.

5. **Adding with recursion.** `sum(n)` is `n + sum(n - 1)`, and `sum(0)` is 0. Write it and calculate `sum(100)`. How many frames of `sum` are on the stack at the same time for `sum(3)`?

6. **Powers.** Write `int power(int base, int exponent)` with recursion: b⁰ = 1 and bᵉ = b · bᵉ⁻¹. What does `power(2, 10)` give?

::::{div}
:class: afondo
7. **Fibonacci.** `fib(n)` is `fib(n - 1) + fib(n - 2)`, with `fib(0) = 0` and `fib(1) = 1`. Write it with recursion. What does `fib(20)` give? How many times is `fib` called to calculate it? Count them with a variable that counts the calls.

8. **No base case.** What happens when you run `no_end(0)`, the one in section 6? What does GCC say when you compile it?
::::

## Answers

1. `int cube(int x) { return x * x * x; }` and `printf("%d\n", cube(3));` prints `27`.
2. `1`. The `a` in `change` is another variable, in another frame, that starts with a copy of the 1. Having the same name doesn't tie them together. GCC sees it and warns you: `parameter 'a' set but not used`, a parameter that is given a value nobody is going to read.
3. `bool is_even(int n) { return n % 2 == 0; }`. With 7 it returns `false` (0) and with −4, `true` (1): −4 % 2 is 0.
4. `int sign(int n) { if (n < 0) return -1; if (n == 0) return 0; return 1; }`. Each `return` leaves the function right then, so there is no need for any `else`.
5. `int sum(int n) { if (n == 0) return 0; return n + sum(n - 1); }`. `sum(100)` gives 5050. For `sum(3)` there are four frames of `sum` at once, with `n` at 3, 2, 1 and 0, plus the one for `main`.
6. `int power(int b, int e) { if (e == 0) return 1; return b * power(b, e - 1); }`. `power(2, 10)` gives 1024.

::::{div}
:class: afondo
7. `fib(20)` gives 6765, and it takes 21,891 calls. Each call makes two more, and the same calculations are repeated over and over: `fib(18)` is calculated twice, `fib(17)` three times… For this, a loop, or saving what you have already calculated, is much, much faster.
8. When you compile, GCC warns you: `infinite recursion detected`. When you run it, the stack grows until it uses up its maximum size (almost always 8 MB) and the program stops with `SIGSEGV`; in the terminal, `Segmentation fault (core dumped)`.
::::
