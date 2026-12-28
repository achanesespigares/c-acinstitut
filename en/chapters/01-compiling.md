---
title: Compiling and running
subtitle: From the text you write to a program that works
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

You have a recipe written in English and a friend who only speaks Japanese. There are two ways to help her. You can sit next to her and translate each step out loud while she cooks: if the recipe has a mistake in step 7, you both find out when you get to step 7. Or you can translate the whole recipe first, from beginning to end, and give her the page in Japanese: if something doesn't make sense, you find out while you translate, before she turns on the stove.

Python does the first. C does the second.

## The question

What happens between writing a program in C and seeing it work? And what happens when there is an error?

## The idea

A computer's processor doesn't understand C. It understands **machine code**: very simple instructions, written as numbers. A C program is just text, and to make it work you have to translate all of it into machine code. The translator is called a **compiler**, and in this book it is **GCC**.

That is why in C there are two moments, and it pays not to mix them up.

1. **Compiling.** GCC reads the file `program.c` from top to bottom, checks that it is correctly written and, if it is, creates a new file, `program`, with the machine code. If it finds an error, it says so and creates nothing.
2. **Running.** You start `program`. From here on, GCC is gone: the processor runs the machine code.

In a Linux or Mac terminal, the two moments are two commands:

```text
gcc -Wall -Wextra -g -O0 program.c -o program
./program
```

The first one compiles. The options `-Wall -Wextra` ask GCC to warn about anything suspicious, `-g` saves what gdb needs to follow the program line by line and `-O0` tells GCC not to reorder or remove anything when it translates. `-o program` is the name of the file it creates. The second command runs the program: `./` means “the one in this folder”.

:::{important} A compile error is not a runtime error
If GCC finds an error, there is no program: not a single line has run. A runtime error is something else: the program exists and has started running. Both show up in the terminal, but they happen at different moments.
:::

## Building it

### 1 · Hello, world

The smallest program that does something you can see. It has three parts.

- `#include <stdio.h>` brings in the declarations of the input and output library, the one that knows how to print to the terminal. One of them is `printf`.
- `int main(void)` is the **main function**. Every C program starts at `main`, wherever it is in the file. What it does goes between braces.
- `printf` prints text. `\n` inside the text is a line break. `return 0;` ends `main` and returns a 0, which means “everything went well”.

Every statement ends with a semicolon.

:::{tip} Predict
How many lines will run? What is in memory in the meantime?
:::

```c
#include <stdio.h>

int main(void) {
    printf("Hello, world\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/01-compilar-1.json","config":{"etiqueta":"printf","idea":"GCC translates the whole file before anything runs. Then the program starts at main: one line prints, the other finishes.","titulo":"Hello, world"}}
```

Two lines run, both in `main`. The rest aren't statements: `#include` talks to GCC, not to the program, and the braces only mark where `main` begins and ends.

On the stack there is a single frame, the one for `main`, and it is empty: this program has no variables. It will have some in chapter 2.

Look at the terminal. Before `./program` comes the GCC command, and GCC says nothing. In C, no news from the compiler is good news.

### 2 · Printing numbers

`printf` also prints numbers. In the text you put `%d` where a whole number goes, and the numbers come afterward, separated by commas, in the same order. These are called **format specifiers**: `%d` for an integer and `%f` for a number with decimals.

:::{tip} Predict
What is `7 / 2` in C?
:::

```c
#include <stdio.h>

int main(void) {
    printf("%d + %d = %d\n", 2, 3, 2 + 3);
    printf("7 / 2 = %d\n", 7 / 2);
    printf("7 / 2.0 = %f\n", 7 / 2.0);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/01-compilar-2.json","config":{"etiqueta":"%d and %f","idea":"Each % in the text is replaced by the next value in the list. The calculation is done before printing, and the type of the numbers decides how it is done.","titulo":"Numbers in printf"}}
```

`7 / 2` gives **3**. `7` and `2` are integers, and dividing two integers gives an integer: the decimals are dropped, without rounding. It is enough for one of them to have decimals, `2.0`, for the result to be 3.5. `%f` prints it with six decimals: `3.500000`.

:::{important} The type of a number depends on how you write it
`2` is an integer, an `int`; `2.0` is a number with decimals, a `double`. To you they are the same number, but to C they have different types, and the type decides how the calculation is done. That is what all of chapter 2 is about.
:::

### 3 · One semicolon short

Now, an error. The semicolon at the end of the `printf` is missing.

:::{tip} Predict
On which line will GCC say the error is?
:::

```c
#include <stdio.h>

int main(void) {
    printf("Hello, world\n")
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/01-compilar-3.json","config":{"etiqueta":"GCC error","idea":"GCC reads the whole file before it creates the program. If something isn't written correctly, there is no program to run.","titulo":"A compile error"}}
```

GCC hasn't created the program, so there is nothing to run: no stack, no terminal output. Just its message, which you read like this:

- `program.c:4:29` is the file, the line and the column.
- `error: expected ';' before 'return'` is the error: it was expecting a semicolon before `return`.
- Below, it copies the line and marks the column with `^`. It even suggests the fix: the missing `;`.

GCC writes its messages in English, and in this book you'll see them exactly as you'll see them on your computer. In the [Lab](lab.md), each one also comes with an explanation in plain words. And always read **the first error** first: one error can cause others after it.

### 4 · Without `#include`

Another error, a subtler one: the program uses `printf` but doesn't have the `#include <stdio.h>`.

```c
int main(void) {
    printf("Hello, world\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/01-compilar-4.json","config":{"etiqueta":"implicit declaration","idea":"To use a function, GCC needs to know beforehand what it is like. That is what #include brings in.","titulo":"An undeclared function"}}
```

`implicit declaration of function 'printf'`: GCC finds a name that nobody has introduced. It doesn't know what `printf` takes or what it returns, and it refuses to guess. Below, a note says how to fix it: `include '<stdio.h>'`.

This wasn't always an error. For decades, C compilers let it through with a warning, and the program almost always worked. That “almost” was the problem, and since GCC 14 it has been an error.

### 5 · What `main` returns

`main` returns a number, and that number reaches whoever started the program: it is the **exit code**. 0 means that everything went well; any other number, that something failed, and each program decides what each number means.

```c
#include <stdio.h>

int main(void) {
    printf("Something went wrong\n");
    return 3;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/01-compilar-5.json","config":{"etiqueta":"return 3","idea":"The return in main doesn't print anything: the number goes to the terminal, which keeps it for whoever wants to look at it.","titulo":"The exit code"}}
```

The program doesn't print the 3: it returns it. In a terminal, the command `echo $?` shows the exit code of the last program:

```text
$ ./program
Something went wrong
$ echo $?
3
```

In the terminal, it is used to chain programs together. With `./program && echo done`, the second one only runs if the first one ends with 0. With this program, `done` doesn't appear.

::::{div}
:class: afondo
### 6 · The four stages of GCC

`gcc program.c -o program` looks like a single step, but there are four, and GCC can stop after any of them.

1. **Preprocessing** (`gcc -E`). It obeys the lines that start with `#`. `#include <stdio.h>` is replaced by the whole `stdio.h` file, and whatever that file brings in. The 6-line Hello, world becomes 827 lines with GCC 15.2 and the C library of Ubuntu 24.04 (glibc 2.39). Among them is the declaration that was missing in section 4:

   ```text
   extern int printf (const char *__restrict __format, ...);
   ```

2. **Compiling** (`gcc -S`). It translates the C into **assembly**, machine code written with words. This is the `main` of Hello, world, without the directives (the lines that start with a dot and aren't instructions, except the one with the text):

   ```text
   .LC0:
           .string "Hello, world"
   main:
           endbr64
           pushq   %rbp
           movq    %rsp, %rbp
           leaq    .LC0(%rip), %rax
           movq    %rax, %rdi
           call    puts@PLT
           movl    $0, %eax
           popq    %rbp
           ret
   ```

   There is a surprise: it doesn't call `printf` but `puts`, and the text no longer has the `\n`. `puts` prints some text and a line break, without looking for any `%` to replace. GCC knows that `printf("Hello, world\n")` does the same and picks the simpler function, even with `-O0`. `movl $0, %eax` is the `return 0`: the value a function returns goes in the `eax` register. The first instruction, `endbr64`, is a security marker: it tells the processor that jumping in here is allowed.

3. **Assembling** (`gcc -c`). It turns the assembly into real machine code, an **object file** (`program.o`). It can't run yet: `puts` is unresolved. The object file says that it needs it, but not where it is.

4. **Linking.** It joins the object file with the C library, where `puts` is, and creates the executable. Chapter 17 takes a careful look at each stage.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Starting it | `gcc program.c -o program` and then `./program` | `python3 program.py` | `rustc program.rs` and then `./program` |
| When it is translated | Beforehand, all of it | While it runs | Beforehand, all of it |
| Printing a line | `printf("Hello, world\n");` | `print("Hello, world")` | `println!("Hello, world");` |
| `7 / 2` | 3 (two integers) | 3.5 | 3 (two integers) |
| `-7 / 2` | −3 | −3.5 (and `-7 // 2` gives −4) | −3 |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. C and Rust translate the whole program before running it, and they drop the decimals of an integer division toward zero. Python divides with decimals, and its integer division, `//`, rounds down.
:::

## Connections

- Integer division and the type of numbers are the same story as in [chapter 1 of the SQL book](https://sql.antonychanes.com/en/chapters/select): in PostgreSQL, `7 / 2` also gives 3.
- The Python interpreter that the [Python book](https://python.antonychanes.com/en/) uses is written in C, and it is compiled with a C compiler such as GCC.

## What is still missing

The programs in this chapter have no variables: the stack has a frame, but it is empty. As soon as a program stores a number, that number has to be somewhere in memory and take up some room. How much does an integer take up? And a number with decimals? And what happens if the number doesn't fit? In chapter 2 every value becomes bytes, and you can see the bytes.

## Exercises

1. **Your greeting.** Change Hello, world so that it prints two lines: `Hello, I'm` and your name on the second one. Do you need two `printf` calls, or is one enough?

2. **No line break.** Remove the `\n` from Hello, world and run it in a terminal. Where does the next thing the terminal prints show up?

3. **Divisions.** What does `printf("%d %d %f\n", 10 / 4, 10 % 4, 10 / 4.0);` print? The `%` operator gives the remainder of the integer division. Predict it before you check.

4. **Reading an error.** This program doesn't compile. What will GCC say, and on which line?

   ```c
   #include <stdio.h>

   int main(void) {
       printf("Hello\n");
       return 0
   }
   ```

5. **One capital letter too many.** What happens if you write `Printf` instead of `printf`? Read the whole GCC message: what does it suggest?

6. **A big exit code.** Change the `return 3` in section 5 to `return 300`. What does `echo $?` show?

::::{div}
:class: afondo
7. **What an `#include` brings in.** Run `gcc -E program.c | wc -l` with Hello, world. How many lines do you get on your computer? Why might it not be 827?

8. **`puts` or `printf`?** With `gcc -S program.c -o -`, look at which function the assembly calls in these three cases: `printf("Hello\n")`, `printf("Hello")` and `printf("%d\n", 5)`. Why does the function change only in the first one?
::::

## Answers

1. One is enough: `printf("Hello, I'm\nTony\n");`. Every `\n` is a line break, wherever it is. With two `printf` calls you get the same result.
2. The program prints `Hello, world` without ending the line, and the next thing the terminal prints (the prompt, such as `$`) appears right after it, on the same line.
3. `2 2 2.500000`. `10 / 4` is an integer division and gives 2; the remainder, `10 % 4`, is also 2; `10 / 4.0` has decimals and gives 2.5, which `%f` prints with six decimals.
4. `program.c:5:13: error: expected ';' before '}' token`. The semicolon of `return 0`, on line 5, is missing. GCC notices when it reaches the brace on line 6, and that is why it says “before `}`”.
5. It is an error: `implicit declaration of function 'Printf'; did you mean 'printf'?`. To C, `Printf` and `printf` are different names, and nobody has declared `Printf`. GCC looks for a similar name that it does know and suggests it.
6. `44`. On Linux, the exit code is a number from 0 to 255: of the value `main` returns, only the remainder of dividing it by 256 gets through, and 300 − 256 = 44. That is why programs use small codes.

::::{div}
:class: afondo
7. With GCC 15.2 and glibc 2.39 (Ubuntu 24.04) you get 827 lines. With another version of the C library, or on a Mac, `stdio.h` is a different file, and it brings in other declarations.
8. The first one calls `puts`; the other two, `printf`. `puts` always adds a line break at the end, so it can only replace a `printf` whose text ends in `\n` and has nothing to substitute. `printf("Hello")` doesn't end the line, and `printf("%d\n", 5)` has a `%d`.
::::
