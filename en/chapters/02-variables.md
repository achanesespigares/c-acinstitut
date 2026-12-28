---
title: Variables and types
subtitle: Every value takes up bytes
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

At the entrance to a gym there is a wall of lockers. Each one has a number painted on the door and a size: the small ones are for a set of keys, the big ones for a backpack. When you arrive, they give you a locker the size of what you've brought. What you keep inside changes every day; the number and the size don't.

A computer's memory is a wall of lockers of one **byte** each, numbered one after another. The number of each locker is its **address**.

## The question

When a program stores a number, where does it store it? How much room does it take up? And what happens if the number doesn't fit?

## The idea

A **variable** is a name for a piece of memory. When you declare it, you tell C two things: its name and its **type**.

```c
int age = 17;
```

The type, `int`, decides three things:

1. **How many bytes it takes up.** An `int` takes up 4.
2. **Which values fit.** 4 bytes can hold about 4.3 billion different values.
3. **How those bytes are read.** The same bytes mean one thing in an `int` and another in a `float`.

A function's variables live in its frame on the stack, and each one has its address. The `sizeof` operator says how many bytes a variable or a type takes up.

## Building it

### 1 · One variable

:::{tip} Predict
`age` is 17. Which bytes are in memory? And what about when it is 18?
:::

```c
#include <stdio.h>

int main(void) {
    int age = 17;
    printf("I'm %d years old\n", age);
    age = age + 1;
    printf("Next year, %d\n", age);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/02-variables-1.json","config":{"etiqueta":"int","idea":"A variable is a spot in memory with a name. Assigning it a value means changing the bytes in that spot.","titulo":"A variable on the stack"}}
```

Before line 4, `age` already has its spot in the frame of `main`: 4 bytes at a specific address. But it appears in gray, and what is in those bytes is left over from whatever was in that memory before. Until a line gives it a value, a variable in C holds nothing you can use.

Afterward, the bytes are `11 00 00 00`. They are in **hexadecimal**, base 16, with two digits per byte: `11` in hexadecimal is 1 · 16 + 1 = 17. The other three bytes are zeros. With `age = age + 1` the first one changes: `12`, which is 18.

The `=` sign in C isn't the equals sign of mathematics: it is an instruction. “Calculate what is on the right and store it in the variable on the left.” That is why `age = age + 1` makes sense: it reads 17, adds 1 and stores 18 in the same spot.

### 2 · Each type has its size

C has types for integers of several sizes, for numbers with decimals and for true or false.

| Type | What for | Bytes (Linux, x86-64) |
|---|---|---|
| `char` | a character, or a very small integer | 1 |
| `short` | a small integer | 2 |
| `int` | an integer | 4 |
| `long` | a big integer | 8 |
| `float` | a number with decimals | 4 |
| `double` | a number with decimals, more precise | 8 |
| `bool` | `true` or `false` | 1 |

The C standard fixes almost no sizes: only that `char` takes up 1 byte, some minimums for each type and that each integer type is at least as big as the previous one. These are the sizes on Linux with an x86-64 processor. On Windows, for example, a `long` takes up 4 bytes.

:::{tip} Predict
How many bytes do the seven variables take up on the stack, all together?
:::

```c
#include <stdio.h>

int main(void) {
    char letter = 'A';
    short small = 1000;
    int age = 17;
    long population = 1'702'814;
    float price = 2.5f;
    double pi = 3.141592653589793;
    bool passed = true;
    printf("%c %d %d %ld\n", letter, small, age, population);
    printf("%.2f %.15f %d\n", price, pi, passed);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/02-variables-2.json","config":{"etiqueta":"sizeof","idea":"Each type takes up a fixed number of bytes, and each variable has its spot in the function's frame.","titulo":"Seven types"}}
```

All together they add up to 1 + 2 + 4 + 8 + 4 + 8 + 1 = 28 bytes. Each type has a format in `printf`: `%ld` for a `long`, and `%.2f` or `%.15f` to print a number with 2 or with 15 decimals. Notice three details of the program, too.

- `1'702'814` is the population of Barcelona on January 1, 2024, according to the city register, written with **digit separators**. The apostrophe doesn't change the number: it only makes it easier to read. It is new in C23.
- `2.5f` has an `f` to make it a `float`. Without it, `2.5` would be a `double`.
- `bool`, `true` and `false` have been C keywords since C23. Before that, you had to write `#include <stdbool.h>`. `printf` prints `true` as 1, because to C a `bool` is a number that can only be 0 or 1.

### 3 · A `char` is a number

The single quotes, `'A'`, don't store a letter: they store its **code**, a number. In the ASCII code, `A` is 65, `B` is 66, and so on up to `Z`. `%c` prints the character with that code; `%d`, the number.

:::{tip} Predict
What does line 6 print?
:::

```c
#include <stdio.h>

int main(void) {
    char letter = 'A';
    letter = letter + 2;
    printf("%c %d\n", letter, letter);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/02-variables-3.json","config":{"etiqueta":"char","idea":"A char is a byte with a number inside. If you print it as a character, you get the letter with that code.","titulo":"Letters that are numbers"}}
```

`'A' + 2` is 65 + 2 = 67, which is `C`. In memory there is only one byte, `43` in hexadecimal. Whether it is a letter or a number depends on how you print it.

### 4 · When it doesn't fit

An `unsigned char` is a byte with no sign: it stores integers from 0 to 255. What happens if it is 255 and you add 1?

:::{tip} Predict
`c` starts at 254. What is it after you add 1 to it twice?
:::

```c
#include <stdio.h>

int main(void) {
    unsigned char c = 254;
    c = c + 1;
    c = c + 1;
    printf("%d\n", c);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/02-variables-4.json","config":{"etiqueta":"overflow","idea":"A byte can hold 256 different values. Past the last one, you start again from 0, like the odometer of an old car.","titulo":"A byte that wraps around"}}
```

254 is `fe`; 255 is `ff`, the full byte. And 255 + 1 is 256, which needs a ninth bit. There is no room for it, so it is lost, and `00` is left. C doesn't warn you or stop the program: unsigned types wrap around, and that is written in the standard.

:::{warning} Signed types are another story
If a **signed** variable, such as an `int`, goes past its maximum, the standard doesn't say what happens: it is **undefined behavior**. The program may give a negative number, or the compiler may assume that it never happens and do something else. You'll see it in chapter 19.
:::

### 5 · 0.1 doesn't fit

Something similar happens with decimals, but it is better hidden. A `float` or a `double` stores numbers in **binary**, and in binary 0.1 has infinitely many digits, like 1/3 in decimal. You have to cut it off somewhere.

:::{tip} Predict
If you print 0.1 with 20 decimals, do you get a 1 followed by 19 zeros?
:::

```c
#include <stdio.h>

int main(void) {
    float f = 0.1f;
    double d = 0.1;
    printf("%.20f\n", f);
    printf("%.20f\n", d);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/02-variables-5.json","config":{"etiqueta":"float and double","idea":"A float or a double stores the binary number closest to the one you write, not that number. With more bytes, it gets closer.","titulo":"The 0.1 that is really stored"}}
```

Below the bytes of each variable, the viewer gives the number they store **exactly**. The `float`, with 4 bytes, stores 0.100000001490116…, and goes wrong at the ninth decimal digit. The `double`, with 8 bytes, stores 0.1000000000000000055…, and goes wrong at the eighteenth. Neither of them stores 0.1.

That is why in C, and in almost every language, `0.1 + 0.2` isn't exactly 0.3. For calculations with money you use integers: the cents.

::::{div}
:class: afondo
### 6 · The bytes, backward

Look again at the bytes of `age` in section 1: `11 00 00 00`. The least significant byte, the one with the units, goes **first**. x86-64 processors store integers that way, and it is called **little-endian**: the little end goes first. With 258, which is 1 · 256 + 2, you can see it better.

:::{tip} Predict
`m` is −1 and `u` is 4,294,967,295. Which bytes does each one have?
:::

```c
#include <stdio.h>

int main(void) {
    int n = 258;
    int m = -1;
    unsigned int u = 4294967295;
    printf("%d %d %u\n", n, m, u);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/02-variables-6.json","config":{"etiqueta":"little-endian","idea":"The bytes of an integer are stored from the least significant to the most significant. And the same bytes give different numbers depending on the type.","titulo":"The order of the bytes"}}
```

258 is stored as `02 01 00 00`: first the 2, then the 1 of the 256s.

`m` and `u` have the **same bytes**, `ff ff ff ff`. Read as an `unsigned int` they are 4,294,967,295, the biggest number that fits in 4 bytes. Read as an `int` they are −1. Signed integers use **two's complement**: the highest bit counts as −2³¹ instead of +2³¹. Since C23, the standard requires it: before that, a compiler could store negative numbers in another way.

Look, too, at the addresses in section 2. GCC hasn't placed the variables in the order in which they are written. Each one is at an address that is a multiple of its size, and between them there isn't a single wasted byte: the two 1-byte types, `letter` and `passed`, have ended up together. The standard allows it: where each variable goes is up to the compiler.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| An integer | `int age = 17;` | `age = 17` | `let age: i32 = 17;` |
| Who decides the type | You, when you declare it | The value | You, or the compiler infers it |
| How much room it takes up | 4 bytes | 28 bytes: an object with its type and its reference count (`sys.getsizeof(17)`) | 4 bytes |
| 255 + 1 in one byte | With `unsigned char`, it gives 0 | Integers have no fixed size: it gives 256 | With `u8`, the program stops: `attempt to add with overflow`. If the compiler can see it coming, it doesn't even compile |

Checked with GCC 15.2, Python 3.13 and Rust 1.97 (in Rust, compiling in debug mode, which is what `rustc` uses without `-O`). C and Rust leave the bytes in view, and the type fixes the size. Python hides memory: an integer grows as much as it needs to. Faced with a byte that has no more room, C wraps around without a word and Rust stops and says so.
:::

## Connections

- The problem with 0.1 is the same one as in the [chapter on precision in the MATLAB book](https://matlab.antonychanes.com/capitulos/precision) (in Spanish). MATLAB works with `double`, the same as C's `double`.
- Fixed-size types come back in the [SQL book](https://sql.antonychanes.com/en/): `integer` takes up 4 bytes in PostgreSQL, like an `int`.

## What is still missing

Every variable has an address, and the viewer shows it. But the program doesn't use it for anything yet. Can a program know where its variable is? Can it store that address in another variable and use it to change the first one from far away? That takes pointers, the most important idea in C, and they come in chapter 6. Before that, you need to know how types mix in a calculation: chapter 3.

## Exercises

1. **The sizes.** Write a program that says how many bytes `char`, `short`, `int`, `long`, `long long`, `float`, `double` and `bool` take up. Use `sizeof(int)` and print it with `%zu`.

2. **Calculations in a variable.** What is `x` at the end, and which bytes does it have?

   ```c
   int x = 7;
   x = x * 2;
   x = x - 3;
   ```

3. **Letters and digits.** What does `printf("%c %d\n", 'a' - 32, '7' - '0');` print? In ASCII, the lowercase letters come 32 positions after the uppercase ones, and the digits from `'0'` to `'9'` are consecutive.

4. **Around again.** `unsigned char c = 250; c = c + 10;` What is `c`?

5. **0.1 + 0.2.** What does `printf("%d\n", 0.1 + 0.2 == 0.3);` print? `==` compares two values and gives 1 if they are equal and 0 if not. And `printf("%.17f\n", 0.1 + 0.2);`?

6. **The bytes of 1000.** Which bytes does `int n = 1000;` store? Hint: 1000 = 3 · 256 + 232, and 232 is `e8` in hexadecimal.

::::{div}
:class: afondo
7. **Subtracting from zero.** `unsigned int u = 0; u = u - 1;` What is `u`, and which bytes does it have? What number are those bytes in an `int`?

8. **A `float` that falls short.** What does `printf("%.1f\n", 16777217.0f);` print? A `float` stores 24 significant binary digits, and 16,777,217 is 2²⁴ + 1.
::::

## Answers

1. With `printf("%zu %zu %zu %zu %zu %zu %zu %zu\n", sizeof(char), sizeof(short), sizeof(int), sizeof(long), sizeof(long long), sizeof(float), sizeof(double), sizeof(bool));` you get `1 2 4 8 8 4 8 1` on Linux x86-64. `sizeof` gives a `size_t`, an unsigned integer, and its format is `%zu`.
2. 7 · 2 = 14 and 14 − 3 = 11. The bytes are `0b 00 00 00`: 11 in hexadecimal is `b`, and the byte with the units goes first.
3. `A 7`. `'a'` is 97 and 97 − 32 = 65, which is `A`. `'7' - '0'` is the distance between the two codes, 55 − 48 = 7: this is how you turn a written digit into the number it stands for.
4. 4. 250 + 10 = 260, and only 0 to 255 fit in a byte: 260 − 256 = 4.
5. It prints `0`: they aren't equal. With 17 decimals, `0.30000000000000004`. Neither 0.1 nor 0.2 is stored exactly, and their errors don't cancel out.
6. `e8 03 00 00`. First the byte with the units, 232; then the one with the 256s, which is 3.

::::{div}
:class: afondo
7. `u` is 4,294,967,295, the biggest `unsigned int`, with the bytes `ff ff ff ff`. Subtracting 1 from 0 wraps around backward. The same bytes in an `int` are −1.
8. `16777216.0`. With 24 binary digits, between 2²⁴ and 2²⁵ a `float` can only store even numbers. 16,777,217 is exactly halfway between two of them, and a tie goes to the one whose last binary digit, of its 24, is 0: 16,777,216.
::::
