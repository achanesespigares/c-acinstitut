---
title: Expressions and conversions
subtitle: What type a calculation has
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

A student has a 7, an 8 and another 8. (In Spain, grades run from zero to ten.) Her average is 23 / 3, a 7.67, which is rounded to 8 on the report card. You write a program in C to calculate it and you get exactly 7. The program hasn't failed: it has done just what you asked. You asked for a calculation between integers.

## The question

When a calculation mixes numbers of different types, what type is the result? And when does it lose decimals, or something worse?

## The idea

In C, every **expression** has a type, not just every variable. `7 + 8` is an `int`; `7 + 8.0` is a `double`. The type of a calculation is decided by its operands, before anyone looks at where the result will be stored.

The rules, in essence, are three:

1. **Between two integers, the result is an integer.** And an integer division loses the decimals.
2. **If the two operands have different types, the “small” one is converted to the “big” one** before the operation. An `int` and a `double` give a `double`.
3. **When you store a value in a variable, it is converted to the variable's type**, even if it loses something along the way.

To change the type on purpose you use an **explicit conversion**, a *cast*: `(double) n` is the value of `n` converted to `double`.

## Building it

### 1 · The average that doesn't add up

:::{tip} Predict
`wrong` and `right` are both `double`. Why is one 7 and the other 7.67?
:::

```c
#include <stdio.h>

int main(void) {
    int a = 7;
    int b = 8;
    int c = 8;
    double wrong = (a + b + c) / 3;
    double right = (a + b + c) / 3.0;
    printf("%f %f\n", wrong, right);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/03-expresiones-1.json","config":{"etiqueta":"integer division","idea":"The type of a calculation is decided by its operands, not by the variable where you store it. An integer divided by an integer gives an integer.","titulo":"The average of three grades"}}
```

On line 7, `(a + b + c) / 3` is 23 / 3 between two `int`, and it gives the `int` 7. Storing it in a `double` afterward doesn't fix it: by the time it reaches `wrong`, the 7 has already lost its decimals, and it is stored as 7.0.

On line 8, `3.0` is a `double`. By rule 2, the 23 is converted to 23.0 before dividing, and now the division has decimals: 7.666….

There is a third way, without changing the 3: `(double) (a + b + c) / 3`. The cast converts the sum to `double`, and the 3 follows it by rule 2.

### 2 · Storing it cuts it

Rule 3 is at work in every assignment.

:::{tip} Predict
What are `n` and `m`: 4 and −4, or 3 and −3?
:::

```c
#include <stdio.h>

int main(void) {
    int n = 3.99;
    int m = -3.99;
    double d = 7;
    printf("%d %d %f\n", n, m, d);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/03-expresiones-2.json","config":{"etiqueta":"conversion when storing","idea":"A double stored in an int loses its decimals: they are cut off, not rounded. An int stored in a double loses nothing.","titulo":"From double to int and back"}}
```

When it goes from `double` to `int`, C **cuts off** the decimals, toward zero: 3.99 becomes 3, and −3.99 becomes −3. It doesn't round. To round you have to ask for it, for example with the `round` function from `<math.h>`.

Look at the terminal: GCC says nothing, not even with `-Wall -Wextra`. Losing decimals when you store a value is legal in C. If you want a warning, the option is `-Wconversion`.

`double d = 7` goes in the other direction and loses nothing: the integer 7 is stored as 7.0. Look at the bytes: they are nothing like those of an `int` 7, because a `double` stores the number in another way.

### 3 · Who goes first

In `2 + 3 * 4`, the multiplication goes before the addition, as in mathematics. This is **precedence**: `*`, `/` and `%` go before `+` and `-`. And between operators at the same level, you go from left to right.

:::{tip} Predict
What is each one?
:::

```c
#include <stdio.h>

int main(void) {
    int r1 = 2 + 3 * 4;
    int r2 = (2 + 3) * 4;
    int r3 = 10 - 4 - 3;
    printf("%d %d %d\n", r1, r2, r3);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/03-expresiones-3.json","config":{"etiqueta":"precedence","idea":"Multiplication goes before addition, and between equals you go from left to right. Parentheses overrule everything.","titulo":"The order of operations"}}
```

`r1` is 14, not 20. `r3` is 3: first 10 − 4 = 6, then 6 − 3. If it went from right to left, 10 − (4 − 3) would give 9. When in doubt, use parentheses: they cost nothing and are easier to read.

### 4 · Shorthand

Changing a variable based on its own value is so common that C has shortcuts.

| You write | It means |
|---|---|
| `x += 5` | `x = x + 5` (and the same with `-=`, `*=`, `/=`, `%=`) |
| `x++` | adds 1 to `x`; the value of the expression is what `x` was **before** |
| `++x` | adds 1 to `x`; the value of the expression is what `x` is **after** |

Alone, on a line of its own, `x++` and `++x` do the same thing. The difference appears when you use them inside another expression.

:::{tip} Predict
What are `x`, `i` and `j` at the end?
:::

```c
#include <stdio.h>

int main(void) {
    int x = 5;
    x += 5;
    x++;
    int i = x++;
    int j = ++x;
    printf("%d %d %d\n", x, i, j);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/03-expresiones-4.json","config":{"etiqueta":"++ and +=","idea":"x++ gives the old value and then adds; ++x adds and then gives the new value. In both cases, x ends up one higher.","titulo":"Before or after"}}
```

Follow the bytes of `x`: 5, 10, 11. On line 7, `i` gets the 11 and then `x` becomes 12. On line 8, `x` becomes 13 and then `j` gets that 13.

:::{warning} One variable, one change per expression
`x = x++` or `printf("%d %d", x++, x++)` change `x` twice in the same expression, and the standard doesn't say in what order. It is undefined behavior: never write it.
:::

### 5 · Signed and unsigned

Rule 2 hides a trap. When you mix an `int` and an `unsigned int`, the “big” one is the `unsigned int`, and the `int` is converted to it.

:::{tip} Predict
`s` is −1 and `u` is 1. Is `s < u`? `printf` will print 1 if it is and 0 if it isn't.
:::

```c
#include <stdio.h>

int main(void) {
    int s = -1;
    unsigned int u = 1;
    printf("%d\n", s < u);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/03-expresiones-5.json","config":{"etiqueta":"sign","idea":"When you compare an int with an unsigned int, the int is converted to unsigned. −1 becomes the biggest unsigned number.","titulo":"−1 is not less than 1"}}
```

It prints 0: to C, −1 is **not** less than 1. For the comparison, `s` is converted to `unsigned int`, and its bytes, `ff ff ff ff`, read without a sign are 4,294,967,295. It is what you saw in chapter 2: same bytes, another type.

This time GCC does warn you, in amber: `comparison of integer expressions of different signedness`. A warning doesn't stop the compilation, but it almost always points to a mistake. Read them all.

::::{div}
:class: afondo
### 6 · Integer promotions

Before any calculation, C does one more thing: anything smaller than an `int` (a `char`, a `short`, a `bool`) is converted to `int`. It is called **integer promotion**, and it is the reason why a calculation with `char` hardly ever overflows halfway through.

:::{tip} Predict
`p + q` is 300, which doesn't fit in a byte. What are `sum` and `z`?
:::

```c
#include <stdio.h>

int main(void) {
    unsigned char p = 200;
    unsigned char q = 100;
    int sum = p + q;
    unsigned char z = p + q;
    printf("%d %d %zu %zu\n", sum, z, sizeof(p + q), sizeof('A'));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/03-expresiones-6.json","config":{"etiqueta":"integer promotion","idea":"Types smaller than int are converted to int before the operation. The calculation doesn't overflow; whatever is lost is lost when you store it.","titulo":"Two bytes that add up to 300"}}
```

`sum` is 300: `p` and `q` were converted to `int` before the addition, and 300 fits in an `int` with no trouble. `z` is 44: the addition gave 300 here too, but when it is stored in a byte, rule 3 leaves 300 − 256. Compare the bytes: those of `sum` are `2c 01 00 00`, and the one in `z` is `2c`, the first of them. Storing in a byte means keeping the least significant byte and throwing the others away.

The terminal confirms it with `sizeof`: `p + q` takes up 4 bytes, not 1. And there is a surprise: `sizeof('A')` is 4 as well. In C, a constant in single quotes is an `int`, not a `char`. In C++ it is the other way around, and `sizeof('A')` is 1.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| `(7 + 8 + 8) / 3` | 7 | 7.666666666666667 | 7 |
| The average with decimals | `(a + b + c) / 3.0` | `/` already gives it; `//` is integer division | `(a + b + c) as f64 / 3.0` |
| `int` and `double` in the same calculation | The `int` is converted automatically | It is converted automatically | Error when compiling: you have to convert with `as` |
| −1 < 1 without a sign | 0: the −1 is converted | `True`: there are no unsigned integers | Error when compiling: `expected i32, found u32` |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. C converts silently, sometimes with a warning. Python has no fixed-size types, and the division `/` always gives decimals. Rust never converts on its own: if the types don't match, it doesn't compile.
:::

## Connections

- Integer division in PostgreSQL, in [chapter 1 of the SQL book](https://sql.antonychanes.com/en/chapters/select), is the same trap: `7 / 2` also gives 3, and `23 / 3`, 7.
- `x += 5` and `x++` come back in every loop in chapter 4.

## What is still missing

So far, every program runs all its lines, one after another, just once. But a report card has to decide whether the average is a pass or a fail, and it has to do the same calculation for every student in the class. How does a program choose which line to run? And how does it repeat? In chapter 4 the arrow in the viewer starts to jump.

## Exercises

1. **Quotients and remainders.** What does `printf("%d %d %d\n", 17 / 5, 17 % 5, -17 / 5);` print?

2. **A half that is zero.** `double r = 1 / 2;` What is `r`? Fix it in two different ways.

3. **Cut off when stored.** `int k = 2.99 * 3;` What is `k`?

4. **Precedence.** What is `2 + 3 * 4 - 6 / 2`? Write out the steps.

5. **Before or after.** `int x = 5; int y = x++ + 10;` What are `x` and `y`?

6. **The percentage of passes.** 17 out of 23 have passed. What do `printf("%d%%\n", 17 * 100 / 23);` and `printf("%d%%\n", 17 / 23 * 100);` print? (`%%` prints one `%`.) Why don't they give the same?

::::{div}
:class: afondo
7. **`char` or `int`.** What do `sizeof(char)` and `sizeof('A')` give? And in C++?

8. **Subtracting without a sign.** `unsigned int u = 3; int i = -5;` What does `printf("%u\n", u + i);` print? And if you convert the result with `(int) (u + i)`?
::::

## Answers

1. `3 2 -3`. 17 = 5 · 3 + 2. With negative numbers, integer division cuts toward zero: −17 / 5 = −3.4, which becomes −3.
2. `r` is 0.0: `1 / 2` is a division between integers and gives 0, before it ever reaches `r`. You fix it with `1.0 / 2` or with `(double) 1 / 2`.
3. 8. `2.99 * 3` is a `double`, 8.97, and when it is stored in an `int` the decimals are cut off.
4. 11. First `3 * 4 = 12` and `6 / 2 = 3`; then, from left to right, `2 + 12 = 14` and `14 - 3 = 11`.
5. `x` is 6 and `y` is 15. `x++` gives the old 5, which is added to 10, and then `x` becomes 6.
6. `73%` and `0%`. In the first one, `17 * 100 = 1700` and `1700 / 23 = 73` (73.9 cut off). In the second one, `17 / 23` already gives 0, and 0 · 100 = 0. With integers, it is best to multiply before you divide.

::::{div}
:class: afondo
7. `sizeof(char)` is 1 and `sizeof('A')` is 4: in C, `'A'` is an `int`. In C++, `'A'` is a `char`, and `sizeof('A')` is 1.
8. `4294967294`. `i` is converted to `unsigned int` and the calculation wraps around: 3 − 5 = −2, which without a sign is 2³² − 2. With `(int) (u + i)`, those same bytes are read with a sign and give −2.
::::
