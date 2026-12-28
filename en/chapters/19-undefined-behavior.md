---
title: Undefined behavior
subtitle: What C doesn't promise
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

Several times in the book the same phrase has come up: going past the maximum of an `int` (chapter 2), the subtraction in the `qsort` comparator (chapter 15), writing to a `const` (chapter 17), shifting a number 32 bits (chapter 18). They all compile, and they are all **undefined behavior**.

Until now we have been leaving it for later. This is the chapter.

## The question

What does it mean for something to be “undefined” in C? If the program compiles and gives a result, why not trust it? And how do you find these mistakes?

## The idea

The C standard distinguishes three things that aren't the same:

- **Implementation-defined**: the result depends on the compiler, but it has to be written in its manual. `sizeof(long)` is 8 with GCC on x86-64, and `-8 >> 1` is −4, because GCC documents it that way (chapter 18).
- **Unspecified**: there are several allowed options, and the compiler chooses one without having to say which. The order in which the arguments of a function are calculated is like that.
- **Undefined**: the standard sets no conditions at all. The program can give one result or another, stop, or do something that has nothing to do with what you wrote. And the compiler doesn't have to warn you.

The third one is the dangerous one, for a reason that isn't obvious. A correct C program has no undefined behavior, so the compiler can **assume that it never happens**, and use that assumption to optimize. If it does happen, the result depends on how you compile: what works with `-O0` may stop working with `-O2`.

## Building it

The viewers in this chapter compile, as always, with `-O0`. What the same program does with `-O2`, optimized, is explained in the text: it has been checked with GCC 15.2.

### 1 · An `int` that goes over

:::{tip} Predict
`x` is `INT_MAX`, the biggest `int`. What is `x + 1`?
:::

```c
#include <stdio.h>
#include <limits.h>

int main(void) {
    int x = INT_MAX;
    int y = x + 1;
    printf("%d %d\n", x, y);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/19-indefinido-1.json","config":{"etiqueta":"overflow","idea":"Going past the maximum of an int is undefined behavior. Here it wraps around to −2147483648, but C doesn't promise it.","titulo":"2147483647 + 1"}}
```

With `-O0`, the processor simply adds: `ff ff ff 7f` plus 1 is `00 00 00 80`, and with two's complement that is −2147483648. It prints `2147483647 -2147483648`.

But C doesn't say that it has to be that way. With **unsigned** integers, wrapping around is what the standard requires, and `UINT_MAX + 1u` is always 0. With signed ones, going over is undefined behavior. GCC has a tool that detects it while the program is running, the **UndefinedBehaviorSanitizer**: with `gcc -fsanitize=undefined`, the same program warns you on line 6:

```text
program.c:6:9: runtime error: signed integer overflow: 2147483647 + 1 cannot be represented in type 'int'
```

### 2 · Checking when it is already too late

:::{tip} Predict
`add_one` wants to warn you if `x + 1` has gone over: if the result is less than `x`, it has wrapped around. Does it print `it went over`?
:::

```c
#include <stdio.h>
#include <limits.h>

int add_one(int x) {
    int y = x + 1;
    if (y < x)
        printf("it went over\n");
    return y;
}

int main(void) {
    int r = add_one(INT_MAX);
    printf("%d\n", r);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/19-indefinido-2.json","config":{"etiqueta":"-O0 versus -O2","idea":"The check comes after the overflow. With -O0 it works; with -O2, GCC deletes it, because it assumes that the overflow can't happen.","titulo":"A warning that disappears"}}
```

With `-O0`, yes: `y` is −2147483648, which is less than `x`, and it prints `it went over`. It looks as if the check works.

Now compile the same thing with `-O1` or `-O2`. The program prints only `-2147483648`, without the warning. GCC reasons like this: an `int` can't go over, because that would be undefined behavior; so `x + 1` is always greater than `x`, `y < x` is always false, and the whole `if` isn't needed. It deletes it. It isn't a bug in GCC: the program had asked for something that C doesn't define.

If you write the condition in one go, `x + 1 < x`, GCC turns it into 0 even with `-O0`. The right way is to check **before** adding, without ever going over: that is exercise 4.

### 3 · A variable with no value

:::{tip} Predict
`peek` prints `x` without giving it any value. What does it print?
:::

```c
#include <stdio.h>

void hide(void) {
    int secret = 42;
    printf("hide %d\n", secret);
}

void peek(void) {
    int x;
    printf("peek %d\n", x);
}

int main(void) {
    hide();
    peek();
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/19-indefinido-3.json","config":{"notas":{"6":"<code>x</code> isn't given any value. It is at <code>0x7fffffffecbc</code>, the same address that <code>secret</code> had, and its bytes, <code>2a 00 00 00</code>, are the ones it left there."},"etiqueta":"no value","idea":"A variable with no value holds the leftovers of what was in its spot on the stack before. Here, the secret of a function that has already ended.","titulo":"The secret in hide"}}
```

It prints `peek 42`. Look at the addresses: the frame of `peek` takes up the spot left by the frame of `hide`, and `x` lands right where `secret` was. Nobody cleared those bytes when `hide` ended, and `x` reads them as they are.

GCC warns you when you compile, in the terminal: `'x' is used uninitialized`. And you can't rely on the result: compiled with `-O2`, the same program prints `peek 0`. Using the value of a local variable that has never been given one is undefined behavior.

### 4 · Shifting 32 places

:::{tip} Predict
An `unsigned int` has 32 bits. What is `1u << 32`? And `1u << 31`?
:::

```c
#include <stdio.h>

int main(void) {
    unsigned int n = 32;
    unsigned int x = 1u << n;
    unsigned int y = 1u << (n - 1);
    printf("%u %u\n", x, y);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/19-indefinido-4.json","config":{"bits":true,"etiqueta":"shifting","idea":"Shifting a number by as many bits as it has, or more, is undefined. The processor uses only the lowest 5 bits of the count: 32 becomes 0.","titulo":"1 << 32 gives 1"}}
```

You would expect 0: the 1 falls off the left end. But `x` is 1. The shift instruction in x86 processors only looks at the lowest 5 bits of the count when the number has 32 bits, and 32 is `100000`: its lowest 5 bits are 0. Shifting 0 places leaves the 1 where it was. `y`, which shifts 31 places, does give 2147483648.

In C, shifting a number by as many bits as it has, or more, is undefined behavior, and each compiler and each processor can do something else. Compiled with `-O2`, the same program prints `0 2147483648`: the same code gives 1 or 0 depending on how you compile it.

### 5 · Unspecified isn't undefined

:::{tip} Predict
`next` returns 1 the first time and 2 the second. What does `printf("%d %d\n", next(), next())` print?
:::

```c
#include <stdio.h>

int counter = 0;

int next(void) {
    counter = counter + 1;
    return counter;
}

int main(void) {
    printf("%d %d\n", next(), next());
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/19-indefinido-5.json","config":{"etiqueta":"unspecified","idea":"C doesn't say in what order the arguments of a function are calculated. Here, GCC calculates the one on the right first.","titulo":"2 1"}}
```

It prints `2 1`. In the viewer you can see why: the first call to `next` is the one in the second argument, which gets the 1, and the second call is the one in the first argument, which gets the 2. GCC on x86-64 calculates the arguments here from right to left.

This isn't undefined but **unspecified**: the two calls to `next` don't mix: one runs from start to finish and then the other, and the standard only leaves open which one goes first. Another compiler may print `1 2`, and both are right. The program shouldn't depend on that order: if it matters, you calculate the arguments on two lines before the call.

::::{div}
:class: afondo
### 6 · The division that doesn't fit

:::{tip} Predict
`INT_MIN / -1` should be 2147483648. Does it fit in an `int`?
:::

```c
#include <stdio.h>
#include <limits.h>

int main(void) {
    int a = INT_MIN;
    int b = -1;
    int c = a / b;
    printf("%d\n", c);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/19-indefinido-6.json","config":{"etiqueta":"SIGFPE","idea":"−2147483648 / −1 doesn't fit in an int. It is undefined, and the x86 processor stops the program with the same signal as a division by zero.","titulo":"SIGFPE without dividing by zero"}}
```

It doesn't fit: the biggest `int` is 2147483647, one less. The result can't be represented, and that is undefined behavior, like any other signed overflow. Here the outcome is drastic: the x86 division instruction reports a quotient that doesn't fit with the same exception as a division by zero, and the system stops the program with `SIGFPE`. UBSan names it before it happens: `division of -2147483648 by -1 cannot be represented in type 'int'`.

### 7 · How to look for undefined behavior

You can't see undefined behavior in the code, and sometimes not in the result either. These are the tools, from the cheapest to the most complete:

- **GCC's warnings**, with `-Wall -Wextra`. They find the cases that can be seen without running anything: a variable used without a value (section 3) or `i++ + i++` (exercise 3).
- **UndefinedBehaviorSanitizer**, with `-fsanitize=undefined`. It watches every signed addition, every shift and every division while the program is running, and gives you the file, the line and the column.
- **AddressSanitizer**, with `-fsanitize=address` (chapters 7 and 10). It watches memory: going outside an array, using a freed block, freeing it twice.

None of them finds everything: a sanitizer only sees what happens in the runs you try. You use them together while you are writing the program, and chapter 23 is devoted to them.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Going past the maximum of an integer | Undefined if signed; with `ckd_add` you can check it | There is no maximum: `2**31` is `2147483648` | In debug mode, it stops; `checked_add` returns `None` |
| Reading outside an array | Undefined: it reads whatever is there | `IndexError: list index out of range` | It doesn't compile if the index is in plain sight; otherwise, it stops: `index out of bounds: the len is 3 but the index is 3` |
| Using a variable with no value | Undefined; GCC warns you | You can't: the name doesn't exist until it is given a value, and you get a `NameError` | It doesn't compile: error `E0381` |
| Where there can be undefined behavior | Anywhere | Nowhere, in pure Python code | Only inside `unsafe` |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. Rust has undefined behavior, but only code marked `unsafe` can cause it, and whoever writes it takes responsibility for making sure that the rest of the program can't cause it through that code. In C, any line can.
:::

## Connections

- The comparator `return *a - *b` in chapter 15 overflowed with big numbers, and UBSan found it. Now you know why it isn't enough that it “normally works”.
- C23 added `ckd_add`, `ckd_sub` and `ckd_mul`, in `<stdckdint.h>`, to do additions, subtractions and multiplications that tell you whether the result fits, without ever going over (exercise 5). They are the safe form of the check in section 2.

## What is still missing

In section 3, `x` read the 42 of a function that had already ended, because its frame took up the same spot on the stack. What is really in a frame, besides the variables? Where does a function keep track of where it has to go back to, and how does `malloc` ask the system for memory? That is chapter 20, *The stack and the heap on the inside*.

## Exercises

1. **Which kind is it?** For each one, say whether it is defined, implementation-defined, unspecified or undefined: `UINT_MAX + 1u`, `INT_MAX + 1`, `sizeof(long)`, `-8 >> 1`, the order of `f() + g()`, `1u << 32`.

2. **With UBSan.** Compile the program in section 1 with `gcc -fsanitize=undefined -g` and run it. What does it say? Does it still print the result?

3. **Two `++` at once.** What does GCC say with `-Wall` about `int k = i++ + i++;`? Why is it undefined, if each `++` is clear?

4. **Checking beforehand.** Write `sum_fits(a, b)`, which says whether `a + b` fits in an `int` without doing the addition, by comparing with `INT_MAX - b` or with `INT_MIN - b`. Try it with `(INT_MAX, 1)`, `(5, 1)`, `(INT_MIN, -1)` and `(-5, -1)`.

5. **`ckd_add`.** With `<stdckdint.h>`, from C23, add `INT_MAX` and 1 with `ckd_add(&r, INT_MAX, 1)`. What does it return, and what does it leave in `r`? And with 5 and 1?

6. **A safe shift.** Write `bit(n)`, which returns `1u << n`, and 0 if `n` is 32 or more. What do `bit(0)`, `bit(31)` and `bit(32)` give?

::::{div}
:class: afondo
7. **A loop that doesn't end.** `for (int j = 1; j > 0; j = j * 2) passes = passes + 1;` counts the passes. How many does it make with `-O0`? Compile it with `-O2` and run it with `timeout 2`. What happens, and why?

8. **A `float` that is an `int`.** The function `int f(int *a, float *b) { *a = 1; *b = 2.0f; return *a; }` gets the address of the same variable twice, `f(&x, (float *) &x)`. What does it return with `-O0`? And with `-O2`? And with `-O2 -fno-strict-aliasing`?
::::

## Answers

1. `UINT_MAX + 1u` is defined: it is 0, because unsigned integers wrap around. `INT_MAX + 1` is undefined. `sizeof(long)` and `-8 >> 1` are implementation-defined: here they are 8 and −4. The order of `f() + g()` is unspecified. `1u << 32` is undefined.
2. It warns you with `program.c:6:9: runtime error: signed integer overflow: 2147483647 + 1 cannot be represented in type 'int'`, and the program goes on: it prints `2147483647 -2147483648`. By default, UBSan warns and continues.
3. `warning: operation on 'i' may be undefined [-Wsequence-point]`. Both `++` change `i` in the same expression, and C doesn't say which one goes first or when each one is stored: two changes to the same variable with no order between them are undefined behavior. Here it prints `2 1`, but you can't rely on it.
4. `if (b > 0) return a <= INT_MAX - b; return a >= INT_MIN - b;`. `INT_MAX - b` never overflows if `b` is positive, and neither does `INT_MIN - b` if it is negative or zero. It gives 0, 1, 0 and 1.
5. With `INT_MAX` and 1, it returns `true` (1) and leaves in `r` the wrapped-around result, −2147483648: with no undefined behavior, because the addition is done by `ckd_add`, not by C's `+`. With 5 and 1 it returns `false` and `r` is 6.
6. `return n < 32 ? 1u << n : 0;` gives 1, 2147483648 and 0.

::::{div}
:class: afondo
7. With `-O0` it makes 31 passes: `j` gets to 2³⁰, and when it is doubled it goes over and wraps around to a negative number, which stops the loop. With `-O2` it doesn't end, and `timeout` stops it (code 124). GCC reasons that a positive `int` multiplied by 2 can't go over, so `j > 0` is always true, and it removes the condition. The solution is in [`checks/19-undefined-behavior-j.c`](https://github.com/achanesespigares/c-acinstitut/blob/main/en/checks/19-undefined-behavior-j.c).
8. With `-O0`, 1073741824: the bytes of the `2.0f` read as an `int`. With `-O2`, 1. According to the rules of C, writing through a `float *` can't change an `int`, so GCC directly returns the 1 it has just stored. It is the **strict aliasing** rule, which GCC applies from `-O2` up. With `-fno-strict-aliasing` it stops applying it and gives 1073741824 again. To look at the bytes of a `float` as an integer you use `memcpy` (chapter 18).
::::
