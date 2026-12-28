---
title: Sanitizers and Valgrind
subtitle: A program that warns you as soon as it touches what isn't its own
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

AddressSanitizer has already come up several times: in chapter 7 it found an array overflow, in chapter 10 a block used after freeing it and two leaks, and in chapter 19 its companion, UBSan, caught an `int` that overflowed. Always in passing, as one more exercise.

In chapter 22, gdb found who had cleared `total`, but only because we already knew which variable to watch. Many memory errors don't break anything: the program prints a reasonable result and goes on. For those you need something else.

## The question

How do you find a memory error that gives no sign? What tools are there, what does each one see and what gets past them? And how much do they cost?

## The idea

There are two ways to watch all of a program's accesses to memory:

- **Sanitizers** change the program when it is compiled. With `-fsanitize=address`, GCC adds a check before each read and each write: it is **AddressSanitizer** (ASan), which also looks for leaks with **LeakSanitizer**. With `-fsanitize=undefined`, it checks the operations with undefined behavior (chapter 19): it is **UndefinedBehaviorSanitizer** (UBSan). You have to compile again, and the program runs slower: with ASan, about half as fast (section 7).
- **Valgrind** doesn't touch the program. It runs it on a simulated processor and looks at each instruction as it goes by. It works with the usual executable (compiled with `-g`, so that it can give the lines), but the program runs many times slower.

No tool sees everything, and what gets past one is seen by the other.

## Building it

The viewers in this chapter show the same program run in several ways: with nothing, with ASan, with UBSan or with Valgrind. Choose one with the buttons. The terminal shows what the program and the tool print, with the colors they use in a real terminal. In the program, the lines that the report mentions are marked: in dark red, the one with the error; in blue, where the block was allocated; in gray, where it was freed; in ochre, where a value comes from or where a variable is defined.

Everything was printed by GCC 15, ASan, UBSan and Valgrind 3.22 with these programs. The addresses change on each run, because the system places memory at random; so that they always come out the same, the programs were run with that random placement turned off (`setarch -R`), as gdb does. The number between `==` at the beginning of the lines is that of the process, and that one always changes.

### 1 · A block that is too short

:::{tip} Predict
The loop writes `v[3]` in a block of 3 `int`s. With no tools, do you notice anything?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *v = malloc(3 * sizeof(int));
    if (v == NULL)
        return 1;
    for (int i = 0; i <= 3; i++)
        v[i] = i * 10;
    printf("%d %d %d\n", v[0], v[1], v[2]);
    free(v);
    return 0;
}
```

```{anywidget} ../widgets/vigilancia.mjs
{"archivo":"datos/vigilancia/23-sanitizers-1.json","config":{"etiqueta":"heap","idea":"With no tools, writing 4 bytes past the end of a block goes unnoticed. ASan stops the program at the line; Valgrind warns you and lets it go on.","titulo":"Four bytes too many","ejecuciones":["sin","asan","valgrind"],"notas":{"sin":"The fourth <code>int</code> has landed in bytes that didn't belong to the block, but that nobody else was using.","asan":"At the end of the report, the map of the “shadow memory” (section 7): <code>00</code> is 8 bytes that can be used, <code>04</code> only 4 (the block has 12) and <code>fa</code>, the forbidden zone that ASan puts around each block. The bad access is in brackets.","valgrind":"<code>0 bytes after a block of size 12</code>: right after the end, as ASan says. The addresses are different: Valgrind places the blocks in its own way."}}}
```

With no tools, the program prints `0 10 20` and ends normally. The fourth `int` has landed right after the block, in bytes that nobody else was using. The error is there, but this time it does no harm.

ASan stops it dead at line 9, the write, with a report that you read from top to bottom: what happened (`heap-buffer-overflow`, going outside a block on the heap), which access (`WRITE of size 4`), where (`#0 … in main … program.c:9`, the call stack, like gdb's `backtrace`) and which block it went past: `0 bytes after 12-byte region`, allocated at line 5. Valgrind says the same in other words, `Invalid write of size 4`, but it lets the program go on: the `0 10 20` comes out after the warning, and at the end it gives the count: `ERROR SUMMARY: 1 errors`.

### 2 · Memory that is no longer yours

:::{tip} Predict
`p` is freed, and then `q` asks for a block of the same size. What does `p[0]` read?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *p = malloc(4 * sizeof(int));
    if (p == NULL)
        return 1;
    p[0] = 5;
    free(p);
    int *q = malloc(4 * sizeof(int));
    if (q == NULL)
        return 1;
    q[0] = 7;
    printf("%d\n", p[0]);
    free(q);
    return 0;
}
```

```{anywidget} ../widgets/vigilancia.mjs
{"archivo":"datos/vigilancia/23-sanitizers-2.json","config":{"etiqueta":"use after free","idea":"Three runs, three results: with no tools you get the 7 of q; with Valgrind, the 5 from before; with ASan, nothing, because it stops the program first.","titulo":"A dangling pointer","ejecuciones":["sin","asan","valgrind"],"notas":{"sin":"The 7 belongs to <code>q</code>: <code>malloc</code> has given it the same block that <code>p</code> had just freed (chapter 10).","asan":"ASan doesn't hand out freed blocks right away: it keeps them aside for a while, in “quarantine”. So <code>p</code> still points to memory marked as freed, and the read sets off the alarm.","valgrind":"Valgrind also keeps freed blocks aside: <code>q</code> gets another one, and <code>p[0]</code> reads the 5 that was left."}}}
```

GCC already warns you when you compile (`pointer 'p' may be used after 'free'`), but it is only a warning. With no tools, the program prints `7`: `malloc` has given `q` the same block that `p` had just freed (chapter 10), so `p[0]` reads what belongs to `q`. The result depends on how `malloc` hands out memory, and that is what makes it dangerous: with Valgrind, which hands it out differently, you get `5`.

ASan stops at line 14 with `heap-use-after-free` and tells the whole story of the block: where it was freed (`freed by thread T0 here`, line 9) and where it had been allocated (`previously allocated`, line 5). Valgrind tells the same story: `0 bytes inside a block of size 16 free'd`.

### 3 · A global that overwrites another

:::{tip} Predict
It is the program from chapter 22: `grades[3]` clears `total`. Will ASan see it? And Valgrind?
:::

```c
#include <stdio.h>

int grades[3];
int total;

void clear(int n) {
    for (int i = 0; i <= n; i++)
        grades[i] = 0;
}

int main(void) {
    total = 25;
    clear(3);
    printf("total = %d\n", total);
    return 0;
}
```

```{anywidget} ../widgets/vigilancia.mjs
{"archivo":"datos/vigilancia/23-sanitizers-3.json","config":{"etiqueta":"global","idea":"ASan puts forbidden zones between global variables too, and finds the error. Valgrind doesn't check global arrays or those on the stack: it sees nothing.","titulo":"The cleared total, again","ejecuciones":["sin","asan","valgrind"],"notas":{"asan":"With ASan, <code>grades</code> and <code>total</code> are no longer next to each other: between them there is a forbidden zone, and <code>total</code> is 52 bytes further on.","valgrind":"Valgrind only knows where each block on the heap starts and ends. A variable that is global or on the stack isn't a block: to it, <code>grades[3]</code> is the program's memory like any other."}}}
```

ASan finds it: `global-buffer-overflow` at line 8, `0 bytes after global variable 'grades'`. To be able to see it, ASan separates the globals with forbidden zones: with ASan, `total` is no longer right next to `grades`, but 52 bytes further on.

Valgrind sees nothing: `total = 0` and `ERROR SUMMARY: 0 errors`. It isn't a bug in this version: its manual says that Memcheck, the Valgrind tool that watches memory, checks the bounds of the blocks on the heap, but not those of global arrays or of arrays on the stack.

### 4 · A value that nobody set

:::{tip} Predict
`s` doesn't start at 0. Will the program say `correct sum`?
:::

```c
#include <stdio.h>

int sum_to(int n) {
    int s;
    for (int i = 1; i <= n; i++)
        s = s + i;
    return s;
}

int main(void) {
    int t = sum_to(3);
    if (t == 6)
        printf("correct sum\n");
    else
        printf("strange sum\n");
    return 0;
}
```

```{anywidget} ../widgets/vigilancia.mjs
{"archivo":"datos/vigilancia/23-sanitizers-4.json","config":{"etiqueta":"uninitialized","idea":"A variable with no value: ASan doesn't look for it and sees nothing (and it even changes the result). Valgrind does: it warns you at the if that depends on it, and says where it came from.","titulo":"A 0 that was there by chance","ejecuciones":["sin","asan","valgrind"],"notas":{"sin":"On this computer, the place of <code>s</code> had a 0 from before (leftovers, chapter 19), and the sum comes out right by chance.","asan":"With ASan, the frame of <code>sum_to</code> is in another place, with other leftovers: the same sum comes out wrong, and ASan says nothing, because it doesn't look for uninitialized values.","valgrind":"Valgrind keeps track of every bit: it knows that <code>t</code> comes from <code>s</code>, which never got a value. It doesn't warn you when it is read, but when something is decided with it: the <code>if</code> on line 12. With <code>--track-origins=yes</code>, it also says where it came from: the frame of <code>sum_to</code>, at line 3."}}}
```

With no tools, you get `correct sum`: the place of `s` on the stack had a 0 from before, by chance. With ASan, the same program prints `strange sum`, because with the checks the frame changes and the leftovers are different. ASan gives no warning: reading a variable with no value isn't going outside any zone.

Valgrind does warn you: `Conditional jump or move depends on uninitialised value(s)`, at line 12. Valgrind keeps track of which bytes already have a value, and it says nothing when a byte without a value is copied (`t = s` is a copy). It only warns you when the program decides something with it: the `if`. There is a sanitizer for this, MemorySanitizer, but it belongs to the Clang compiler: GCC doesn't have it (exercise 5). With GCC, the tool is Valgrind.

### 5 · What nobody frees

:::{tip} Predict
`copy` allocates memory for each copy. How many bytes are never freed?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *copy(const char *s) {
    char *c = malloc(strlen(s) + 1);
    if (c == NULL)
        exit(1);
    strcpy(c, s);
    return c;
}

int main(void) {
    char *a = copy("soup");
    char *b = copy("purée");
    printf("%s %s\n", a, b);
    free(a);
    return 0;
}
```

```{anywidget} ../widgets/vigilancia.mjs
{"archivo":"datos/vigilancia/23-sanitizers-5.json","config":{"etiqueta":"leaks","idea":"You don't notice a leak while the program is running: you see it at the end. LeakSanitizer and Valgrind count the blocks that nobody freed and say where they were allocated.","titulo":"Seven lost bytes","ejecuciones":["sin","asan","valgrind"],"notas":{"asan":"7 bytes: <code>purée</code> is 6 (the <code>é</code> takes up 2 in UTF-8, chapter 8) plus the 0 at the end. The call stack of the allocation shows the path: <code>malloc</code>, called from <code>copy</code> at line 6, called from <code>main</code> at line 15.","valgrind":"Valgrind ends with the program's code, 0, even though it has found the leak: if you want it to fail, you have to ask for that with <code>--error-exitcode</code>."}}}
```

You don't notice leaks while the program is running. When it ends, LeakSanitizer, which comes with ASan, looks for the blocks that are still allocated and that nobody points to anymore: `Direct leak of 7 byte(s) in 1 object(s)`, allocated at line 6 of `copy`, called from line 15. That is why the program ends with code 1 even though it has printed the right thing. Valgrind says the same: with `--leak-check=full`, `7 bytes in 1 blocks are definitely lost`, with the same path.

::::{div}
:class: afondo
### 6 · What isn't memory

:::{tip} Predict
These are two mistakes from chapter 19: an `int` that overflows and a shift of 32 bits. Will Valgrind see them?
:::

```c
#include <limits.h>
#include <stdio.h>

int main(void) {
    int x = INT_MAX;
    int y = x + 1;
    unsigned n = 32;
    unsigned z = 1u << n;
    printf("%d %u\n", y, z);
    return 0;
}
```

```{anywidget} ../widgets/vigilancia.mjs
{"archivo":"datos/vigilancia/23-sanitizers-6.json","config":{"etiqueta":"UBSan","idea":"UBSan watches the operations with undefined behavior: it warns you at each one, with the line and the column, and lets the program go on. Valgrind only looks at memory: it sees nothing.","titulo":"Two forbidden operations","ejecuciones":["sin","ubsan","valgrind"],"notas":{"ubsan":"<code>program.c:6:9</code> is line 6, column 9: the <code>+</code>. And <code>8:21</code>, the <code>&lt;&lt;</code>.","valgrind":"To Valgrind, both instructions are normal: the processor adds and shifts without complaining (chapter 19). Undefined behavior is a rule of C, and Valgrind doesn't see the C, but the machine code."}}}
```

UBSan warns you at the moment of each operation, with line and column: `signed integer overflow: 2147483647 + 1 cannot be represented in type 'int'` at line 6, and `shift exponent 32 is too large for 32-bit type 'unsigned int'` at line 8. And, unlike ASan, it lets the program go on, and it prints `-2147483648 1`, the same as with no tools. Valgrind sees nothing: the processor knows how to add and shift, and the rule being broken belongs to C, which Valgrind doesn't see.

### 7 · How they watch

ASan keeps one byte of **shadow memory** for every 8 bytes of the program, which says how many of those 8 can be used: `00`, all 8; `04`, the first 4; `fa`, none. Before each access, the code that GCC adds looks at the shadow. Around each block, each array on the stack and each global, ASan leaves a forbidden zone (*redzone*), and freed blocks go through a quarantine before being handed out again. That is the map at the end of the report in section 1. According to its documentation, a program with ASan runs, on average, about twice as slowly.

Valgrind translates the program's machine code, little by little, into new machine code that also keeps track, bit by bit, of which memory already has a value, and byte by byte, of which memory can be used. It doesn't mind if an uninitialized value is copied; according to its manual, it only checks whether a value is initialized when it is used as an address, when it decides a jump (an `if`, a loop) or when it is passed to the system. With `--track-origins=yes`, which the viewers use, it also looks for where it came from, at the cost of running at half the speed. Its guide says that the program runs about 20 to 30 times slower (exercise 8).

The two ways can't be combined: ASan and Valgrind fight over the memory (exercise 7). The usual thing is to compile with `-fsanitize=address,undefined` while you are writing and testing the program, and to run Valgrind from time to time, or when you have to look at an executable that you can't compile again.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Going outside an array | With no tools, nobody warns you; ASan almost always does; Valgrind does if it is on the heap | `IndexError: list index out of range`, always | Always: it doesn't compile if the index is in plain sight; otherwise, *panic* `index out of bounds` |
| Using memory that has been freed | With no tools, nobody warns you; ASan and Valgrind do | It can't happen: Python frees an object when nobody uses it anymore | It doesn't compile: `E0382` |
| Uninitialized values | Valgrind | They don't exist: a variable with no value gives `NameError` | It doesn't compile: `E0381` |

Checked with Python 3.13 and Rust 1.97. In Rust you can write code without these checks, inside `unsafe`, and for that code there are tools like the ones for C.
:::

## Connections

- Chapters 7, 10, 14 and 19, among others, used ASan, LeakSanitizer and UBSan in passing. Here you see what each one is and what gets past it.
- In chapter 27 you write your own `malloc`. ASan and Valgrind each bring their own `malloc`, the one that appears in their reports (`asan_malloc_linux.cpp`, `vgpreload_memcheck`): that is how they know where each block starts and ends. With a `malloc` of your own, that trick no longer works.

## What is still missing

ASan, UBSan and Valgrind only see what happens in the run they watch. If an error is in a branch the program doesn't go through, like `last` with an empty list, in chapter 22, or in an input nobody tried, there is no report. For them to see it, you have to run the program with many cases, and have the computer check by itself that each one gives what it should. That is chapter 24, *Testing a C program*.

## Exercises

1. **On the stack.** In `main`, declare `int v[3];` and fill it with `for (int i = 0; i <= 3; i++) v[i] = i;`. What happens with no tools, with ASan and with Valgrind?

2. **`free` twice.** Free the same block of one `int` twice. What do glibc, ASan and Valgrind say?

3. **Without looking for leaks.** Run the program in section 5, compiled with ASan, with `ASAN_OPTIONS=detect_leaks=0 ./program`. What changes?

4. **The missing zero.** In section 5, change `malloc(strlen(s) + 1)` to `malloc(strlen(s))` and copy only `"soup"`. What do ASan and Valgrind say? How many bytes does `strcpy` write?

5. **Fixed.** Write `int s = 0;` in section 4. What does Valgrind say? And what does GCC say if you compile with `-fsanitize=memory`?

6. **Stopping at the first one.** Run the program in section 6, compiled with UBSan, with `UBSAN_OPTIONS=halt_on_error=1 ./program`. What changes?

::::{div}
:class: afondo
7. **ASan inside Valgrind.** Run the program in section 5, compiled with `-fsanitize=address`, with `valgrind`. What happens?

8. **How much slower?** A program fills and adds up a block of a million `int`s 100 times, and measures how long it takes with `clock()`. Compare it with no tools, with ASan and with Valgrind.
::::

## Answers

1. With no tools, the canary from chapter 7 finds it on the way out of `main`: `*** stack smashing detected ***`, and the program dies with `SIGABRT`. With ASan, it stops earlier, at the write: `stack-buffer-overflow` at line 6, `WRITE of size 4`. With Valgrind, nothing new: it doesn't check arrays on the stack, and you get the same `stack smashing detected` as with no tools.
2. glibc finds it by itself: `free(): double free detected in tcache 2`, and `SIGABRT` (chapter 10). ASan says `attempting double-free`, at the line of the second `free`, and tells you where it was freed the first time and where it was allocated. Valgrind, `Invalid free() / delete / delete[] / realloc()`, with the same story.
3. It no longer looks for leaks: it prints `soup purée` and ends with code 0, without any report. The tools can be adjusted with environment variables, without compiling again.
4. ASan: `heap-buffer-overflow`, `WRITE of size 5`, `0 bytes after 4-byte region`, inside `strcpy`, called from line 9. `strcpy` copies the 4 characters of `soup` and the 0 at the end, 5 bytes, into a block of 4: the 0 is left outside (chapter 8). Valgrind warns you of a write of 1 byte (`Invalid write of size 1`), right after the block, and then of a read of 1 byte in `strlen`, when `printf` looks for the end of the string (GCC has changed it to `puts`, chapter 21).
5. `ERROR SUMMARY: 0 errors from 0 contexts`, and `correct sum`, now not by chance. GCC doesn't know `-fsanitize=memory`: `unrecognized argument to '-fsanitize=' option: 'memory'`. MemorySanitizer belongs to Clang.
6. UBSan stops at the first error: it only prints the warning for line 6, and the program ends with code 1, without printing anything else.

::::{div}
:class: afondo
7. It doesn't work: `ASan runtime does not come first in initial library list`, and the program ends with code 1 without doing anything. Valgrind puts its own libraries before the program's, and ASan needs to be the first.
8. On this computer, about 0.24 s with no tools, between 0.25 and 0.28 s with ASan and about 3.2 s with Valgrind: ASan, between 5% and 20% more; Valgrind, about 13 times as much. It changes from one run to the next and from one program to another: this one does very little besides reading and writing.
::::
