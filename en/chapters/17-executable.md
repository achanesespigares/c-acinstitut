---
title: From code to executable
subtitle: What happens between gcc and ./program
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

In chapter 1, `gcc program.c -o program` turned out to be four stages in a row: preprocessing, compiling, assembling and linking. Since then, every program in the book has been a single file, and every variable has lived on the stack, inside a function, or on the heap, requested with `malloc`.

Real programs aren't like that. They are split into many files, they use variables that don't belong to any function and they have lines that aren't C, such as `#define`. All of that is dealt with by the stages between what you write and the executable.

## The question

What does each stage do with your program? Where do the functions, the strings and the variables end up inside the executable? And how are several files put together into a single program?

## The idea

The **preprocessor** works with text, before the compiler sees a single line of C. `#include` pastes in a whole file, and `#define` replaces one word with another. It knows nothing about types or operators.

Then the compiler and the assembler translate each `.c` file separately into an **object file** (`.o`). Besides the machine code, the object has a **symbol table**: the list of what it defines (its functions and its global variables) and of what it needs from outside.

The **linker** puts the objects and the libraries together, looks for each missing symbol, and places each thing in a **section** of the executable:

- `.text`, the code of the functions;
- `.rodata`, the data that can't be changed, such as the strings in quotes;
- `.data`, the global variables with an initial value;
- `.bss`, the global variables that start at zero.

When you run the program, the system loads those sections into memory. The variables that live in them exist before `main` starts and until the program ends.

## Building it

From this chapter on, the viewer also shows, above the stack, the variables that don't live on it: the **global** ones and the **`static`** ones, each with the section of the executable it is in.

### 1 · A macro isn't a function

:::{tip} Predict
`SQUARE(1 + 2)` should be 3 squared. What does the program print?
:::

```c
#include <stdio.h>

#define SQUARE(x) x * x
#define GOOD_SQUARE(x) ((x) * (x))

int main(void) {
    int a = SQUARE(1 + 2);
    int b = GOOD_SQUARE(1 + 2);
    printf("%d %d\n", a, b);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/17-ejecutable-1.json","config":{"etiqueta":"#define","idea":"The preprocessor replaces the text of the macro before it reaches the compiler. It doesn't calculate anything: it copies.","titulo":"Five instead of nine"}}
```

`a` is 5. The preprocessor has replaced `SQUARE(1 + 2)` with `x * x`, with `1 + 2` in place of each `x`, letter by letter. With `gcc -E`, which stops after preprocessing, you can see what the compiler really gets:

```text
int a = 1 + 2 * 1 + 2;
int b = ((1 + 2) * (1 + 2));
```

Multiplication goes before addition, so the first line is 1 + 2 + 2 = 5. In `GOOD_SQUARE`, the parentheses around each `x` and around the whole macro keep the pieces together, and it gives 9. That is what the manual of the GCC preprocessor recommends: parentheses around each argument and around the whole definition.

The viewer never gets to see `SQUARE`. When gdb stops on line 7, the program it is running is already the one from `gcc -E`: the macro disappeared before compiling.

### 2 · Variables off the stack

:::{tip} Predict
`visit` takes nothing and returns nothing. What does the program print?
:::

```c
#include <stdio.h>

int visits = 0;
int record = 3;

void visit(void) {
    visits = visits + 1;
    if (visits > record)
        record = visits;
}

int main(void) {
    visit();
    visit();
    visit();
    visit();
    printf("%d visits, record %d\n", visits, record);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/17-ejecutable-2.json","config":{"etiqueta":"global","idea":"A global variable isn't in any frame: it lives in a section of the executable for the whole program, and any function can read it and change it.","titulo":"Four visits"}}
```

`visits` and `record` are declared outside any function: they are **global variables**. At the first step they are already in memory, with their value, before `main` does anything. Each call to `visit` changes `visits` without receiving it, and the program prints `4 visits, record 4`.

Look at their sections. `record`, which starts at 3, is in `.data`. `visits` is in `.bss`, even though it says `= 0`: GCC puts everything that starts at zero in `.bss`. The GCC manual says so: by default, the variables that start at zero go to `.bss`. A global with no initial value also starts at 0, because C requires it: anything that lasts the whole program starts at zero if it isn't given another value, and it is set up only once, before `main`.

A global is convenient, because you don't have to pass it from function to function, but any function can change it. In a big program, finding out who changed a global and when is much harder than following an argument.

### 3 · A variable that remembers

:::{tip} Predict
`next_turn` sets `turn` and `times` to 0 and adds 1 to them. What do the three calls print?
:::

```c
#include <stdio.h>

int next_turn(void) {
    static int turn = 0;
    int times = 0;
    turn = turn + 1;
    times = times + 1;
    printf("turn %d, times %d\n", turn, times);
    return turn;
}

int main(void) {
    next_turn();
    next_turn();
    next_turn();
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/17-ejecutable-3.json","config":{"etiqueta":"static","idea":"A static variable inside a function lives off the stack: it keeps its value from one call to the next, and only that function can see it.","titulo":"Turn 1, 2, 3"}}
```

It prints `turn 1`, `turn 2` and `turn 3`, and `times 1` in all three. `times` is a normal variable: each call creates a new frame, and in it a new `times` that starts at 0. `turn` is `static`, and it isn't in any frame: the viewer shows it off the stack, in `.bss`, as “static in next_turn”.

The `= 0` of a `static` doesn't run on each call. The program sets the initial value only once, before `main` starts, as with a global. That is why gdb doesn't even stop on line 4. `turn` lasts the whole program, like a global, but it can only be used inside `next_turn`.

### 4 · Where each thing lives

:::{tip} Predict
Put these in order, from the lowest address to the highest: the code of `twice`, the text `"hello"`, `total`, `zero`, the block from `malloc` and `local`.
:::

```c
#include <stdio.h>
#include <stdlib.h>

const int limit = 10;
int total = 7;
int zero;

int twice(int x) {
    return 2 * x;
}

int main(void) {
    int local = 1;
    const char *text = "hello";
    int (*f)(int) = twice;
    int *block = malloc(sizeof(int));
    if (block == NULL)
        return 1;
    *block = f(total + local);
    printf("%d %s %d %d\n", *block, text, limit, zero);
    free(block);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/17-ejecutable-4.json","config":{"etiqueta":"sections","idea":"The code, the strings, the globals, the heap and the stack are in different areas of memory, always in the same order.","titulo":"A map of memory"}}
```

These are the addresses in the viewer, from lowest to highest:

| What | Address | Where |
|---|---|---|
| The code of `twice` | `0x555555555189` | `.text` |
| `limit` and the text `"hello"` | `0x555555556004` and `0x555555556008` | `.rodata` |
| `total` | `0x555555558010` | `.data` |
| `zero` | `0x555555558018` | `.bss` |
| The block from `malloc` | `0x5555555592a0` | the heap |
| `local` | `0x7fffffffecb4` | the stack |

First comes the code, then what can't be changed, and then the globals: the sections, in the order in which the linker places them in the executable. The heap starts after them, and the stack is very far away, near the end of the addresses a program can use. `limit` is `const`, and that is why it is in `.rodata`, next to the strings.

The executable's symbol table says the same. `nm` shows it: the address of each symbol inside the executable and a letter with its section.

```text
0000000000002004 R limit
000000000000119b T main
0000000000004010 D total
0000000000001189 T twice
0000000000004018 B zero
```

`T` is `.text`, `R` is `.rodata`, `D` is `.data` and `B` is `.bss`. The addresses from `nm` are the ones in the viewer minus `0x555555554000`, the place where the program is loaded. Inside gdb, that place is always the same. Outside, it changes on each run, so that an attacker doesn't know where each thing is, but the distances inside the executable don't change.

### 5 · The linker can't find it

:::{tip} Predict
The program uses `twice`, which is declared on line 3 and isn't defined anywhere. At which stage does it fail?
:::

```c
#include <stdio.h>

int twice(int x);

int main(void) {
    int a = twice(21);
    printf("%d\n", a);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/17-ejecutable-5.json","config":{"etiqueta":"linker","idea":"A declaration is enough for the compiler. The linker needs the definition, in this file or in another one.","titulo":"undefined reference"}}
```

The compiler translates `main` without complaining. Line 3 is a **declaration**: it promises that there is a function `twice` that takes an `int` and returns an `int`, and that is enough for the compiler to prepare the call. Where the address of `twice` would go, it leaves a blank with its name. At the end, the linker looks for the **definition**, the body of the function, to fill in the blank. It doesn't find it in the program or in the C library, and it stops: `undefined reference to 'twice'`.

Normally the definition is in another file. This is how you split a program into three files:

- `twice.h` has the declaration, `int twice(int x);`;
- `twice.c` starts with `#include "twice.h"` and has the definition, `int twice(int x) { return 2 * x; }`;
- `main.c` includes `twice.h` and calls `twice`.

```c
#include <stdio.h>
#include "twice.h"

int main(void) {
    int a = twice(21);
    printf("%d\n", a);
    return 0;
}
```

With quotes, `#include` looks first in the file's own folder; with `<>`, in the system folders. `gcc -c main.c` and `gcc -c twice.c` compile each file separately, without linking, and `nm` shows the symbol table of each object:

```text
$ nm main.o
0000000000000000 T main
                 U printf
                 U twice
$ nm twice.o
0000000000000000 T twice
```

`U` means “undefined here”: `main.o` needs `twice` and `printf`. `gcc main.o twice.o -o program` links them: the linker finds `twice` in `twice.o` and `printf` in the C library, and the program prints `42`. `gcc main.c twice.c -o program` does it all in one go.

Each function is defined in a single file and declared, through the `.h`, in all the ones that use it. The same goes for global variables: the `.h` has `extern int total;`, which only declares, and one `.c` has `int total = 0;`, which defines it. And whatever is `static` outside the functions doesn't leave the file: another file can't use it, even if it declares it.

::::{div}
:class: afondo
### 6 · What can't be written to

:::{tip} Predict
`p` points first to `maximum` and then to `limit`. Both are 10. What happens on line 11?
:::

```c
#include <stdio.h>

const int limit = 10;
int maximum = 10;

int main(void) {
    int *p = &maximum;
    *p = 20;
    printf("maximum = %d\n", maximum);
    p = (int *) &limit;
    *p = 20;
    printf("limit = %d\n", limit);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/17-ejecutable-6.json","config":{"etiqueta":".rodata","idea":"A const global is in .rodata, and the system loads .rodata into read-only memory. Removing the const with a cast fools the compiler, not the memory.","titulo":"SIGSEGV on line 11"}}
```

`*p = 20` changes `maximum` with no trouble: it is in `.data`, which can be written to. It prints `maximum = 20`. The `(int *)` on line 10 tells the compiler that `&limit` is a normal `int *`, without `const`, and GCC accepts it without a warning. But `limit` is in `.rodata`, and the system loads that section into read-only memory. Line 11 tries to write there and the program gets `SIGSEGV`.

According to the C standard, writing to something declared `const` is **undefined behavior**: anything can happen, and here the system stops the program. Chapter 19 is devoted entirely to that kind of mistake.

### 7 · Underneath the library: system calls

`printf` and `fopen` don't write to the screen or open files by themselves. They ask the operating system to do it with **system calls**: `openat` to open a file, `write` to write bytes, `close` to close it. `strace` runs a program and writes down each system call it makes, with its arguments and what it returns.

This is the first program in chapter 16, the one that saves two grades in `grades.txt` and prints `Saved`, with its output sent to a file. These are its `openat`, `write` and `close` calls from the moment it opens `grades.txt`:

```text
openat(AT_FDCWD, "grades.txt", O_WRONLY|O_CREAT|O_TRUNC, 0666) = 3
write(3, "Ana 8.5\nBiel 7\n", 15)       = 15
close(3)                                = 0
write(1, "Saved\n", 6)                  = 6
```

`fopen(…, "w")` becomes `openat` with “write only, create if it doesn't exist, empty if it does”, and the system returns a number: **descriptor** 3, the one the viewer showed in the `FILE` in chapter 16. The two `fprintf` are a single `write` of 15 bytes, when `fclose` empties the buffer. And `printf` is a `write` to descriptor 1, which is `stdout`. 0 is `stdin` and 2 is `stderr`: all three are open from the moment the program starts.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Macros | `#define` replaces text: `SQUARE(1 + 2)` gives 5 | It has none | `macro_rules!` puts in the whole expression: `square!(1 + 2)` gives 9 |
| Changing a global from a function | Directly | With `global`; without it, the assignment creates a local variable | With `static mut`, and only inside `unsafe` |
| What is translated in one go | Each `.c` file, separately, into a `.o` | Each module, to bytecode, when it is imported | The whole crate: all its files together |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. In Python, `visits = visits + 1` inside a function without `global` gives `UnboundLocalError: cannot access local variable 'visits' where it is not associated with a value`: the assignment makes `visits` local, and the local one has no value yet. In Rust, changing a `static mut` outside `unsafe` is error `E0133`. Rust requires it because a variable that the whole program can change is a source of bugs that are hard to find.
:::

## Connections

- In [chapter 17 of the SQL book](https://sql.antonychanes.com/en/chapters/execution-order), a query is written in one order and runs in another, and a name from the `SELECT` doesn't exist yet in the `WHERE`. Something similar happens here: what you write isn't what the compiler gets, and a macro no longer exists when the program is compiled.
- In the project in chapter 27 you'll write your own `malloc` in a separate file, and the linker will put it together with the program that uses it, like `twice.c` in section 5.

## What is still missing

In section 4, the viewer shows each variable as bytes, and `limit`, which is 10, is `0a 00 00 00`: the least significant byte goes first. `nm` prints the addresses in hexadecimal, with 16 digits. How is a number really stored in memory, what happens with negative ones, and how do you change a single bit? That is chapter 18, *Bits and bytes*.

## Exercises

1. **A macro for the maximum.** With `#define MAX(a, b) a > b ? a : b`, what is `10 * MAX(2, 3)`? See what the compiler gets with `gcc -E` and fix the macro.

2. **Two `n`.** There is a global `int n = 5;`. The function `change` does `int n = 1; n = n + 1;`. After you call it, what is the global? And if you remove the `int` from `int n = 1` in `change`?

3. **The letters of `nm`.** Predict the letter that `nm` gives for each symbol in this file, and check it with `gcc -c letters.c` and `nm letters.o`:

   ```c
   int a = 1;
   int b;
   const int c = 2;
   static int d = 3;
   int another(void);

   int f(void) {
       return a + b + c + d + another();
   }
   ```

4. **Two files.** Split a function `sum(a, b)` and a `main` that prints `sum(2, 3)` into `sum.h`, `sum.c` and `main.c`. What happens if you compile only `main.c`? And if `main.c` doesn't include `sum.h`?

5. **A global in the `.h`.** `count.h` has `int total;`, and it is included by `main.c` and by `count.c`, which has a function `add_one` that adds 1 to `total`. What does `gcc main.c count.c` say? Fix it.

6. **A million zeros.** Compile a program with the global `int big[1000000];` and another one with `int big[1000000] = {1};`. How big is each executable? Why?

::::{div}
:class: afondo
7. **Included twice.** `point.h` defines `struct point` and the constant `static const struct point ORIGIN = {0, 0};`. `line.h` includes `point.h`, and `main.c` includes both. Does it compile? Fix it with an include guard: `#ifndef POINT_H`, `#define POINT_H` and `#endif`.

8. **Counting the calls.** A program prints three lines with three `printf` calls. With `strace -e trace=write ./program > output.txt`, how many `write` does it make to descriptor 1? And if you put `fflush(stdout)` after the first two?
::::

## Answers

1. It is 2, not 30. `gcc -E` shows `int r = 10 * 2 > 3 ? 2 : 3;`: the `10 *` sticks to the first 2, and `20 > 3` is true, so the result is the `2` after the `?`. With `#define MAX(a, b) ((a) > (b) ? (a) : (b))` it gives 30.
2. It is still 5: `int n = 1` creates a local `n` that hides the global one, and `change` only touches its own. Without the `int`, `n = 1` is the global one, which ends up as 2. With `-Wall -Wextra`, GCC doesn't warn you that a local hides a global; with `-Wshadow`, it does: `declaration of 'n' shadows a global declaration`.
3. `a` is `D` (`.data`), `b` is `B` (`.bss`), `c` is `R` (`.rodata`), `f` is `T` (`.text`) and `another` is `U`: it is used and not defined in this file. `d` gets a lowercase `d`: it is in `.data`, but the lowercase letter says that it is local, because of the `static`, and another file can't use it.
4. With all three files, `gcc main.c sum.c -o program` prints `5`. Without `sum.c`, it compiles, but the linker says `undefined reference to 'sum'`. Without the `#include "sum.h"` it doesn't even get to linking: GCC 15 gives the error `implicit declaration of function 'sum'`. Calling a function without declaring it hasn't been allowed since C99, but GCC let it through with a warning; since GCC 14 it is an error.
5. The linker says `multiple definition of 'total'`: each `.c` that includes `count.h` defines its own `total`, and there are two. Before GCC 10, the linker merged into a single variable all the globals without an initial value that had the same name, without saying anything (it still does with `-fcommon`); since GCC 10 it is an error. The fix is to put `extern int total;` in `count.h` and `int total = 0;` only in `count.c`. The program prints `2`.
6. The one with `int big[1000000];` is 15,808 bytes, and the one with `= {1}` is 4,015,824: 4 MB more. The first array starts at zero and goes to `.bss`, for which the file only records the size (`size` says `bss 4000032`). The second one has an initial value, even if it is a single 1, and goes to `.data`, which stores every byte in the file: the 4,000,000 of the array.

::::{div}
:class: afondo
7. It doesn't compile: `error: redefinition of 'ORIGIN'`. `point.h` gets into `main.c` twice, once directly and once through `line.h`. With the guard, the second time `POINT_H` is already defined and the preprocessor skips everything up to the `#endif`: it compiles, and the program returns 3. Notice that `struct point`, repeated, gave no error: since C23 you can define the same `struct` twice if the two definitions are equal. You can't do that with a variable that has an initial value.
8. A single `write`, `write(1, "one\ntwo\nthree\n", 14)`: with the output going to a file, `stdout` is fully buffered and sends everything at the end (chapter 16). With the two `fflush`, three. In a terminal it would be three as well, one per line.
::::
