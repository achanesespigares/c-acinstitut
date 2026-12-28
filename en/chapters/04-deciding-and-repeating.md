---
title: Deciding and repeating
subtitle: The arrow starts to jump
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

You are grading a class's exams. You pick up the first one, look at the grade and decide: pass or fail. You put it on its pile and pick up the next one. You do the same, exam after exam, until there are none left.

There are two things in that task that the programs in the previous chapters couldn't do: **decide** (do one thing or another depending on what you see) and **repeat** (do the same thing while there are exams left).

## The question

How does a program choose which line to run next? And how does it go back to repeat?

## The idea

So far, the arrow in the viewer has moved down line by line. **Control statements** make it jump, and they all work the same way: they look at a **condition** and, depending on its value, they take one path or another.

- `if` and `else` decide: if the condition is true, one block runs; if not, another one does.
- `while` and `for` repeat: as long as the condition is true, they run their block again.

And in C a condition is nothing special: it is an expression that gives a number. **0 is false, and any other number is true.** A comparison such as `grade >= 5` gives 1 if it is true and 0 if it isn't.

## Building it

### 1 · Deciding: `if` and `else`

A block of statements goes between braces. The `if` runs the first block if its condition is true; if not, the `else` runs the second one. With `else if` you can chain several questions: they are asked in order, and as soon as one is true, the rest are no longer looked at. (Here, as in Spain, five out of ten is a passing grade.)

:::{tip} Predict
The grade is a 7.5. How many conditions are checked before anything is printed?
:::

```c
#include <stdio.h>

int main(void) {
    double grade = 7.5;
    if (grade >= 9) {
        printf("Excellent\n");
    } else if (grade >= 7) {
        printf("Good\n");
    } else if (grade >= 5) {
        printf("Pass\n");
    } else {
        printf("Fail\n");
    }
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/04-decidir-1.json","config":{"etiqueta":"if and else","idea":"The conditions are looked at in order. The first one that is true decides the path, and the rest of the if is skipped completely.","titulo":"A grade in words"}}
```

Follow the arrow: line 5, `grade >= 9` is false; line 7, `grade >= 7` is true; line 8, it prints `Good`; and from there it jumps to line 14. Two conditions have been checked, and lines 9 to 13 haven't been touched.

The order matters. If the first question were `grade >= 5`, a 9.5 would print `Pass` and never get to the one for `Excellent`.

### 2 · Repeating while: `while`

`while` is an `if` that goes back: it checks the condition, runs the block, and checks it again. When it is no longer true, the program goes on from the line after the block.

:::{tip} Predict
How many times is the condition `n > 0` checked?
:::

```c
#include <stdio.h>

int main(void) {
    int n = 3;
    while (n > 0) {
        printf("%d\n", n);
        n--;
    }
    printf("Go!\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/04-decidir-2.json","config":{"etiqueta":"while","idea":"The while checks, runs and goes back. The condition is checked one more time than the loop makes passes: the last check is the one that says it is over.","titulo":"Countdown"}}
```

Four times: with `n` at 3, 2 and 1 it is true and the loop makes a pass; with `n` at 0 it is false, and the arrow jumps to line 9. On every pass, the arrow goes up from line 7 to line 5.

If nothing inside the block changed `n`, the condition would always be true and the program would never end: an **infinite loop**. Inside a `while` there has to be something that brings the condition closer to its end.

### 3 · Repeating by counting: `for`

Many loops have the same shape: a variable that starts at a value, a condition and a step. `for` puts all three on a single line:

```text
for (start; condition; step) { block }
```

For example, 1000 euros at 5% compound interest, for three years.

:::{tip} Predict
How much money is there after three years? And what happens to `t` when the loop ends?
:::

```c
#include <stdio.h>

int main(void) {
    double balance = 1000.0;
    for (int t = 1; t <= 3; t++) {
        balance = balance * 1.05;
        printf("Year %d: %.2f\n", t, balance);
    }
    printf("At the end: %.2f\n", balance);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/04-decidir-3.json","config":{"etiqueta":"for","idea":"The for puts the start, the condition and the step together on one line. Its variable appears when the loop starts and disappears when it ends.","titulo":"Compound interest"}}
```

1050, 1102.50 and 1157.62 euros. On every pass, the arrow goes back to line 5, where the step, `t++`, and the condition are carried out. Line 5 is visited four times: three that lead to a pass and a last one, with `t` at 4, that ends the loop.

1157.62? Look at the exact value of `balance` in memory: 1157.625, exactly halfway between 1157.62 and 1157.63. This time the number is stored without error, because 0.625 is 5/8 and in binary it takes three digits. When there is an exact tie, the `printf` in the Linux C library rounds toward an even last digit, and 2 is even. It is the default rule of the standard for floating-point numbers, IEEE 754: if ties were always rounded up, over many calculations the error would build up in the same direction.

`t` is declared inside the `for`, and it only exists there: it appears in the frame of `main` when the loop starts and disappears when it ends. On line 9, `t` can no longer be used. A variable lives in the block where it is declared, and in no other: that is its **scope**.

### 4 · True is 1

You can store conditions and combine them. `&&` is “and”: true if both are true. `||` is “or”: one is enough. `!` is “not”: it reverses a condition.

:::{tip} Predict
To get into a concert you have to be 18 or be accompanied by an adult. What does line 8 print?
:::

```c
#include <stdio.h>

int main(void) {
    int age = 17;
    bool accompanied = true;
    bool adult = age >= 18;
    bool can_enter = adult || accompanied;
    printf("%d %d %d\n", adult, can_enter, !can_enter);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/04-decidir-4.json","config":{"etiqueta":"&&, || and !","idea":"A comparison gives a number: 1 if it is true and 0 if it isn't. With &&, || and ! you combine them like any other calculation.","titulo":"Conditions you can store"}}
```

`0 1 0`. `age >= 18` is false, and `adult` stores a 0: look at its byte. `accompanied` is 1, and with `||` that is enough for `can_enter` to be 1. `!can_enter` is 0.

### 5 · One `=` too few

`==` compares; `=` assigns. Mixing them up is the most famous mistake in C, because the program compiles anyway.

:::{tip} Predict
`x` is 3. Is anything printed?
:::

```c
#include <stdio.h>

int main(void) {
    int x = 3;
    if (x = 5)
        printf("x is %d\n", x);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/04-decidir-5.json","config":{"etiqueta":"= or ==","idea":"An assignment is an expression too: its value is what it stores. Inside an if, x = 5 stores a 5 and the condition is 5, which is true.","titulo":"The most famous mistake in C"}}
```

It prints `x is 5`. `x = 5` doesn't ask anything: it stores a 5 in `x`, and the value of the whole expression is 5, which isn't 0, so the `if` is true. Look at how `x` changes on line 5, the one with the `if`.

GCC suspects it and warns you: `suggest parentheses around assignment used as truth value`. If you really wanted to assign inside an `if`, you would have to write two pairs of parentheses, `if ((x = 5))`, to show that it is on purpose.

### 6 · Choosing among many: `switch`

When an integer variable can have several values and each one leads to a different path, `switch` is clearer than a chain of `else if`. Each `case` is an entry point, and `break` leaves the `switch`.

:::{tip} Predict
`day` is 2. Which days are printed?
:::

```c
#include <stdio.h>

int main(void) {
    int day = 2;
    switch (day) {
    case 1:
        printf("Monday\n");
        break;
    case 2:
        printf("Tuesday\n");
    case 3:
        printf("Wednesday\n");
        break;
    default:
        printf("another day\n");
    }
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/04-decidir-6.json","config":{"etiqueta":"switch","idea":"A case is only an entry point. If there is no break, the program keeps going down and runs the next case too.","titulo":"A missing break"}}
```

`Tuesday` and `Wednesday`. The `switch` jumps to `case 2:`, prints `Tuesday` and, since there is no `break`, keeps going down: it enters `case 3`, prints `Wednesday` and there it does find a `break`. The `default` runs when no `case` matches.

Going on from one `case` to the next is called *fall-through*, and it is almost always an oversight. GCC warns you with `-Wextra`: `this statement may fall through`. When it is on purpose, C23 has a way to say so, `[[fallthrough]];`, right before the next `case`, and the warning disappears.

::::{div}
:class: afondo
### 7 · Short-circuiting

`&&` and `||` don't always evaluate both sides. `A && B` looks at `A` first: if it is false, the result is already false, and `B` **isn't calculated**. `A || B` does the same the other way around: if `A` is true, `B` isn't calculated. It is called **short-circuit evaluation**, and it isn't an optional optimization: the standard requires it.

It lets you protect a dangerous calculation by putting a check in front of it.

:::{tip} Predict
The two conditions are the same one with its sides swapped. What happens in each?
:::

```c
#include <stdio.h>

int main(void) {
    int n = 0;
    if (n != 0 && 10 / n > 2)
        printf("big\n");
    printf("first one, fine\n");
    if (10 / n > 2 && n != 0)
        printf("big\n");
    printf("second one, fine\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/04-decidir-7.json","config":{"etiqueta":"short circuit","idea":"With &&, if the first side is false, the second one isn't calculated. That is why the order of the sides can be the difference between going on and crashing.","titulo":"The order of the sides"}}
```

On line 5, `n != 0` is false, and `10 / n` is never calculated: the program goes on. On line 8, `10 / n` goes first, and dividing an integer by zero has no answer. The processor stops the program and the system sends it the signal `SIGFPE`. In a terminal you would see `Floating point exception (core dumped)`, even though there isn't a single number with decimals: the name is historical. `second one, fine` is never printed.

Dividing an integer by zero is also undefined behavior. On x86-64 it crashes like this, but the standard doesn't promise it.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Deciding | `if (grade >= 5) { … } else { … }` | `if grade >= 5:` and an indented block | `if grade >= 5.0 { … } else { … }` |
| Counting from 1 to 3 | `for (int t = 1; t <= 3; t++)` | `for t in range(1, 4):` | `for t in 1..=3` |
| `if (x = 5)`? | It compiles (with a warning) | Syntax error: it suggests `==` or `:=` | Error: the condition has to be a `bool` |
| A number as a condition? | Yes: 0 is false | Yes: 0 is false | No: only `true` or `false` |
| Dividing an integer by 0 | Undefined behavior (`SIGFPE` on x86-64) | `ZeroDivisionError` | The program stops: `attempt to divide by zero`. If the compiler can see the zero, it doesn't even compile |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. Python marks blocks with indentation; C and Rust, with braces. Rust doesn't let you use a number as a condition, so the mistake in section 5 can't even compile.
:::

## Connections

- The `CASE WHEN` in the [SQL book](https://sql.antonychanes.com/en/) is a `switch` that chooses a value, and in SQL a comparison with a missing value is neither true nor false.
- Loops go through arrays in chapter 7, and through whole structures from chapter 11 on.

## What is still missing

The program in section 1 turns a single grade into words. For a whole class, you would have to copy those nine lines for each student. And you would have to copy the compound interest calculation for each amount, rate and number of years. Can you write a piece of code once, give it a name and use it with different data? That is what functions are for, and when one function calls another, the stack finally has more than one frame. That is chapter 5.

## Exercises

1. **Even or odd.** Write a program that says whether an `int n` is even or odd. Hint: the remainder of dividing by 2.

2. **Three at a time.** What does this loop print?

   ```c
   for (int i = 0; i < 10; i += 3)
       printf("%d ", i);
   ```

3. **How many passes?** Starting with `int i = 10;`, how many passes does `while (i > 0) i /= 2;` make? Write the values of `i`.

4. **Another grade.** What does the program in section 1 print with a 6.5? And with a 9?

5. **`if (grade = 10)`.** What does this piece of code print, whatever the grade is? What does GCC say?

   ```c
   if (grade = 10)
       printf("Honors!\n");
   ```

6. **From 1 to 100.** Add the numbers from 1 to 100 with a `for`. What do you get?

::::{div}
:class: afondo
7. **`do` and `while`.** `do { … } while (condition);` checks the condition at the end. How many times does the loop `do { printf("hello\n"); } while (0);` print `hello`? And `while (0) { printf("hello\n"); }`?

8. **Without a single `break`.** Remove the two `break` statements from the `switch` in section 6. What does it print with `day` at 2?
::::

## Answers

1. `if (n % 2 == 0) printf("even\n"); else printf("odd\n");`. With `n` at 7 it prints `odd`. Watch out for negative numbers: `-7 % 2` is −1, not 1, so the comparison has to be with 0.
2. `0 3 6 9`. With `i` at 12, the condition `i < 10` is no longer true.
3. 4 passes: `i` goes through 10, 5, 2, 1 and 0. It is an integer division: 5 / 2 is 2, and 1 / 2 is 0.
4. With a 6.5, `Pass`: it doesn't reach 9 or 7, but it does reach 5. With a 9, `Excellent`: `grade >= 9` is true, because `>=` includes the 9.
5. It always prints `Honors!`, and it also changes the grade to 10: `grade = 10` assigns and its value is 10, which is true. GCC warns you: `suggest parentheses around assignment used as truth value`.
6. 5050. It is the sum that, as the story goes, Gauss worked out as a child without a loop: 50 pairs that add up to 101 each.

::::{div}
:class: afondo
7. The `do while` prints `hello` once: the block runs before the condition is looked at. The `while (0)` doesn't print it at all: the condition is false from the start.
8. `Tuesday`, `Wednesday` and `another day`. Without a `break`, from `case 2:` the program goes down to the end of the `switch`, `default` included.
::::
