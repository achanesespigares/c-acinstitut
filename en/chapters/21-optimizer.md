---
title: What the optimizer does
subtitle: The same program, with different instructions
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

Everything you have seen in the viewers was compiled with `-O0`: each variable had its place in the frame, each function saved its `rbp` and each line did exactly what it said. In chapter 19 you got a glimpse of the opposite: with `-O2`, GCC deleted a check and turned a loop into an endless one.

In this chapter we look at what `-O2` does with a correct program, and how to check it.

## The question

What does GCC change when it optimizes? What is left of the variables, the functions and the loops? And how can you see it, if the viewer only follows programs that aren't optimized?

## The idea

A compiler doesn't have to translate the program line by line. C only requires the program to do the same thing **as seen from outside**: what it writes to the terminal and to files, and the accesses to `volatile` variables. It is the **as-if** rule: the compiler can change everything else, as if the program were running exactly as written.

- With `-O0`, GCC makes no use of that freedom: each line is translated separately and each variable lives in memory. That way the debugger finds what it expects.
- With `-O2`, it does make use of it: it does the calculations at compile time, keeps the variables in registers, copies functions into others and removes what isn't needed.

To see it you need the **machine code** that comes out of each version. The tool is `objdump -d`, which disassembles an executable and shows its instructions.

## Building it

The viewers in this chapter are of another kind. They don't run the program step by step: they compile it twice, with `-O0` and with `-O2`, and put the machine code of both versions below the program. To the left of each line is how many instructions GCC has made out of it in each version. Choose a line (with the buttons or by tapping it) and its instructions light up. The blue ones are **copied**: the code of another function that GCC has put there.

The instructions are x86-64. You don't need to read them all: it is enough to count them and look at a few. `mov` copies a value, `add` and `imul` add and multiply, `call` calls a function, `ret` returns, `cmp` and the `j…` compare and jump. Whatever starts with `%` is a register (`%eax`, `%edi`…); `-0x8(%rbp)` is a place in the frame; `$0xc` is the number 12 written as it is. The `nop` do nothing: they are padding, so that a jump lands on a round address, and they aren't counted.

### 1 · Calculations done by GCC

:::{tip} Predict
With `-O2`, how many instructions will be left of lines 4 and 5?
:::

```c
#include <stdio.h>

int main(void) {
    int x = 3 * 4;
    int y = x + 1;
    printf("%d\n", y);
    return 0;
}
```

```{anywidget} ../widgets/ensamblador.mjs
{"archivo":"datos/ensamblador/21-optimizador-1.json","config":{"etiqueta":"constants","idea":"With -O2, GCC does the calculations at compile time: x and y never come to exist, and printf gets 13 directly.","titulo":"x and y don't exist","notas":{"3":"With <code>-O0</code>, <code>main</code> saves <code>rbp</code> and reserves 16 bytes for its frame, as in chapter 20. With <code>-O2</code>, there is no <code>rbp</code>: only <code>sub $0x8,%rsp</code>, so that the stack is aligned to 16 at the <code>call</code>.","4":"Even with <code>-O0</code>, GCC has already multiplied: it stores <code>$0xc</code>, 12, in the place of <code>x</code>. With <code>-O2</code>, <code>x</code> has no place: it doesn't exist.","6":"With <code>-O2</code>, the 13 is already calculated: <code>mov $0xd,%edx</code>. And <code>printf</code> has become <code>__printf_chk</code>, a version that checks the formats (exercise 6)."}}}
```

With `-O0` there are 17 instructions in `main`, and each line has its own. With `-O2`, lines 4 and 5 have none. GCC has done the calculations at compile time, and all that is left is to call `printf` with the 13: `mov $0xd,%edx`. `x` and `y` never come to exist in memory.

The program prints the same thing, `13`: from outside, nobody can tell whether `x` existed.

### 2 · A function that disappears

:::{tip} Predict
`main` calls `sum`. With `-O2`, will there still be a `call`?
:::

```c
#include <stdio.h>

int sum(int a, int b) {
    int s = a + b;
    return s;
}

int main(void) {
    int x = 3 * 4;
    int y = sum(x, 1);
    printf("%d\n", y);
    return 0;
}
```

```{anywidget} ../widgets/ensamblador.mjs
{"archivo":"datos/ensamblador/21-optimizador-2.json","config":{"etiqueta":"inline","idea":"With -O2, GCC copies sum into main (inline), and with the copy it does the calculation at compile time. The call to sum disappears.","titulo":"A call that isn't made","notas":{"4":"With <code>-O2</code>, <code>sum</code> is a single instruction: <code>lea (%rdi,%rsi,1),%eax</code>, which adds the two arguments without going through memory.","10":"With <code>-O0</code>, here is the <code>call</code> to <code>sum</code>. With <code>-O2</code>, nothing is left: GCC has copied <code>sum</code> into <code>main</code> and has done 12 + 1 at compile time."}}}
```

With `-O0`, line 10 prepares the arguments and does a `call` to `sum`, which creates its frame, adds and returns. With `-O2`, there is no call to `sum` left in `main`: GCC has copied its code into `main` (this is called *inlining*), and with the copy in view, it has seen that it all came down to 12 + 1. `main` is the same one as in section 1.

`sum` is still in the executable, with its addition reduced to one instruction, because another file of the program could call it (chapter 17). If it were `static`, nobody else could, and GCC would remove it (exercise 3).

### 3 · Code that isn't needed

:::{tip} Predict
The loop calculates `t`, but nobody uses it. What does GCC do with it?
:::

```c
#include <stdio.h>

int main(void) {
    int t = 0;
    for (int i = 0; i < 1000; i++)
        t = t + i * i;
    int x = 5;
    printf("%d\n", x);
    return 0;
}
```

```{anywidget} ../widgets/ensamblador.mjs
{"archivo":"datos/ensamblador/21-optimizador-3.json","config":{"etiqueta":"dead code","idea":"t isn't used: the loop changes nothing that can be seen from outside, and with -O2 the whole of it disappears.","titulo":"A loop that doesn't run","notas":{"5":"With <code>-O0</code>, the loop makes its 1000 passes. With <code>-O2</code>, not one instruction of it is left."}}}
```

With `-O2`, nothing is left of the loop. Making a thousand passes to calculate a `t` that nobody prints doesn't change what can be seen from outside, so, by the as-if rule, GCC can remove it. It is **dead code**.

That is why measuring the speed of a program is tricky: if the result isn't used, the optimizer may remove exactly what you wanted to measure (chapter 25).

### 4 · A recursion that is a loop

:::{tip} Predict
`factorial` calls itself. With `-O2`, will there be any `call` left inside `factorial`?
:::

```c
#include <stdio.h>

int factorial(int n) {
    if (n <= 1)
        return 1;
    return n * factorial(n - 1);
}

int main(void) {
    printf("%d\n", factorial(5));
    return 0;
}
```

```{anywidget} ../widgets/ensamblador.mjs
{"archivo":"datos/ensamblador/21-optimizador-4.json","config":{"etiqueta":"recursion","idea":"With -O2, factorial no longer calls itself: it is a loop that multiplies. And main doesn't even call it: the 120 is calculated at compile time.","titulo":"No frames to stack","notas":{"6":"With <code>-O0</code>, here is the <code>call</code> of <code>factorial</code> to itself. With <code>-O2</code>, an <code>imul</code> that multiplies and a jump backward: a loop.","10":"With <code>-O2</code>, <code>main</code> passes <code>printf</code> the number <code>$0x78</code>, which is 120: <code>factorial(5)</code> is already calculated."}}}
```

With `-O0`, `factorial(5)` stacks five frames, as in chapter 20. With `-O2`, `factorial` doesn't call itself: it is a loop of four instructions (`imul`, `sub`, `cmp`, `jne`) that keeps multiplying. There are no longer any frames to stack, and a `factorial` like that can't overflow the stack.

And `main` doesn't even call it. With the 5 in view, GCC has calculated `factorial(5)` at compile time, and it passes `printf` the 120 (`$0x78`).

### 5 · An unrolled loop

:::{tip} Predict
`sum_to(n)` adds the numbers from 1 to `n`, one at a time. How many numbers will the `-O2` version add on each pass?
:::

```c
#include <stdio.h>

int sum_to(int n) {
    int s = 0;
    for (int i = 1; i <= n; i++)
        s = s + i;
    return s;
}

int main(void) {
    printf("%d\n", sum_to(100));
    return 0;
}
```

```{anywidget} ../widgets/ensamblador.mjs
{"archivo":"datos/ensamblador/21-optimizador-5.json","config":{"etiqueta":"unrolling","idea":"With -O2, each pass of the loop adds two numbers, i and i + 1, in one go: half the passes and half the comparisons.","titulo":"Two at a time","notas":{"6":"With <code>-O2</code>, the addition is <code>lea 0x1(%rdx,%rax,2),%edx</code>: s + 2·i + 1, which is adding <code>i</code> and <code>i + 1</code> at the same time. And the counter goes up by 2: <code>add $0x2,%eax</code>.","11":"With <code>-O2</code>, <code>main</code> passes <code>printf</code> <code>$0x13ba</code>, 5050, calculated at compile time."}}}
```

With `-O2`, each pass of the loop adds two numbers at the same time, `i` and `i + 1`, in a single instruction, `lea 0x1(%rdx,%rax,2),%edx`, which calculates `s + 2·i + 1`. The counter goes up by 2, so there are half as many passes and comparisons. This is **unrolling** the loop. Before going in, a few instructions look at whether `n` is odd or even, to add the one left over.

The whole program doesn't even use that loop: `main` passes `printf` the 5050, already calculated (`$0x13ba`). The unrolled version would only run if another file called `sum_to`.

::::{div}
:class: afondo
### 6 · Four additions at once

:::{tip} Predict
The program adds the 1000 numbers of an array. Can more than one number be added in one instruction?
:::

```c
#include <stdio.h>

int v[1000];

int main(void) {
    for (int i = 0; i < 1000; i++)
        v[i] = i;
    int s = 0;
    for (int i = 0; i < 1000; i++)
        s = s + v[i];
    printf("%d\n", s);
    return 0;
}
```

```{anywidget} ../widgets/ensamblador.mjs
{"archivo":"datos/ensamblador/21-optimizador-6.json","config":{"etiqueta":"vectorizing","idea":"With -O2, GCC uses the processor's 16-byte registers (%xmm0…): each paddd instruction adds four int at once.","titulo":"Four additions at once","notas":{"10":"With <code>-O2</code>, <code>paddd (%rdx),%xmm0</code> adds four <code>int</code> of <code>v</code>, 16 bytes, in one go to the four that <code>%xmm0</code> holds. At the end, a few instructions put the four partial sums together into one.","11":"The debugging information puts these instructions in the copy of <code>printf</code>, but the ones that use <code>%xmm</code> are the end of the sum: <code>psrldq</code> shifts the bytes of the register and <code>paddd</code> adds the halves, until the four partial sums are in one, which <code>movd</code> takes to <code>%edx</code> for <code>printf</code>."}}}
```

x86-64 processors have 16-byte registers, `%xmm0` to `%xmm15`, and instructions that work with the whole register in one go. `paddd` adds four `int`s to four `int`s. With `-O2`, GCC **vectorizes** the loop: it adds four at a time in `%xmm0`, and at the end it puts the four partial sums together. The first loop, the one that fills `v`, is vectorized too: `movaps` stores four numbers in one go. GCC has done this with `-O2` since version 12, only when it clearly pays off; with `-O3`, it vectorizes a lot more (exercise 7).

`v` is global, so filling it can be seen from outside (another file could read it), and GCC doesn't remove it.

### 7 · Debugging an optimized program

For the debugger, an optimized program is awkward. In the program from section 1, compiled with `-O2`, gdb still knows that `x` is 12, because GCC records it in the debugging information. But `print &x` answers `Can't take address of "x" which isn't an lvalue`: `x` has no address, because it isn't in memory. At other times gdb only says `<optimized out>`, or jumps from one line to another in a different order from the program's.

That is why the viewers in the book use `-O0`, and that is why, for debugging, the GCC manual recommends `-Og`: it optimizes whatever doesn't get in the debugger's way (chapter 22).
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Who optimizes | GCC, with `-O1`, `-O2`, `-O3`, `-Os` | The *bytecode* compiler, not much: for example, it does calculations with constants | `rustc -O` or `cargo build --release` |
| How you see the result | `objdump -d` or `gcc -S` | `dis.dis(…)`: `x = 3 * 4` is `LOAD_CONST 12` | `rustc --emit asm` |
| `sum(12, 1)`, without and with optimization | 1 `call` to `sum`, and none with `-O2` | It is always called | 1 `call` to `sum`, and none with `-O` |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. In Python, the *bytecode* is run by an interpreter, instruction by instruction: there is no machine code to disassemble.
:::

## Connections

- Chapter 19 showed the other side: the optimizer assumes that there is no undefined behavior. With a correct program, like the ones in this chapter, the result is the same with `-O0` as with `-O2`. With an incorrect one, it doesn't have to be.
- Chapter 25 measures speed. What you have seen here (dead code, calculations done at compile time) is the first thing to keep in mind if you want a measurement to mean anything.

## What is still missing

You now know how to read the inside of a program: the stack, the heap, the sections of the executable, the machine code. But when a program fails, how do you look for the mistake without a tailor-made viewer? With the tool the viewer is made with: **gdb**. Part V starts with chapter 22, *Debugging with gdb*.

## Exercises

1. **Five levels.** Compile the program in section 5 with `-O0`, `-O1`, `-O2`, `-O3` and `-Os`, and count the instructions in `sum_to` with `objdump -d --disassemble=sum_to` (without counting the `nop`). Which one gives the fewest? And the most?

2. **`volatile`.** In the program in section 1, declare `volatile int x = 3 * 4;`. What is left of `x` with `-O2`?

3. **`static`.** With `static int sum(int a, int b)`, does `sum` appear in the `-O2` executable? Look at it with `nm`. And with `-O0`?

4. **Without copying.** Compile the program in section 2 with `-O2 -fno-inline`. Does the `call` to `sum` come back?

5. **`printf` without `%`.** Compile `printf("Hello\n");` with `-O0` and with `-O2`. Which function does it really call?

6. **`__printf_chk`.** `echo | gcc -O2 -dM -E -` prints the macros that GCC defines before compiling. Look for `_FORTIFY_SOURCE`. What value does it have with `-O2`? And with `-O0`? What does it have to do with `__printf_chk`?

::::{div}
:class: afondo
7. **With and without vectorizing.** Count the instructions with `%xmm` in `main` in the program in section 6 with `-O2` and with `-O2 -fno-tree-vectorize`. And those in `sum_to` in section 5 with `-O3`.

8. **gdb with `-O2`.** Compile the program in section 1 with `-g -O2`, stop in `main` with gdb and ask for `print x`, `print y` and `print &x`. Do it again with `-O0`, stopping at line 6. What changes?
::::

## Answers

1. `-O0`: 16. `-O1`: 14. `-O2`: 21. `-O3`: 50. `-Os`: 10. The one with the fewest is `-Os`, which optimizes for size. The one with the most is `-O3`, which vectorizes the loop (exercise 7). Optimizing doesn't always mean shrinking: `-O2` unrolls the loop, and that costs instructions.
2. With `volatile`, `x` goes back to memory: `movl $0xc,0xc(%rsp)` stores it, and `mov 0xc(%rsp),%edx` reads it again before adding 1. An access to a `volatile` variable counts as something that can be seen from outside, and the as-if rule doesn't let it be removed.
3. With `-O2`, no: `nm` doesn't find it. It is `static`, nobody from outside can call it, and its only call is copied into `main`, so GCC doesn't write it out. With `-O0` it is there: `t sum`, with the lowercase `t` of local symbols (chapter 17).
4. Yes: a `call` to `sum` in `main`. `-fno-inline` forbids copying functions, and without the copy GCC can no longer do the calculation at compile time.
5. `puts`, with `-O0` and with `-O2`. A `printf` with a fixed text that ends in `\n` is the same as `puts`, which doesn't have to look for `%` in the text, and GCC swaps them even without optimizing.
6. With `-O2`, `#define _FORTIFY_SOURCE 3`; with `-O0`, nothing. Ubuntu's GCC defines `_FORTIFY_SOURCE` when it optimizes, and then glibc's header files change `printf` to `__printf_chk`, which checks the format at runtime. That is why, in section 1, the `-O2` call is to `__printf_chk`.

::::{div}
:class: afondo
7. With `-O2`, `main` has 16 instructions with `%xmm`; with `-fno-tree-vectorize`, none. `sum_to` with `-O3` has 13: `-O3` vectorizes it too, adding four values of `i` each time.
8. With `-O2`, `print x` gives `12` and `print y` gives `13`: gdb knows them from the debugging information. But `print &x` gives `Can't take address of "x" which isn't an lvalue`: it isn't in memory. With `-O0`, `print &x` gives `(int *) 0x7fffffffecd8`, its place in the frame of `main`.
::::
