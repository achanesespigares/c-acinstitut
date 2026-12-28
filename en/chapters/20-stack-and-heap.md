---
title: The stack and the heap on the inside
subtitle: What lies between the variables
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

In chapter 19, a variable with no value, `x`, read the 42 left there by another function, `hide`, which had already ended. Its frame had landed in exactly the same spot on the stack.

It wasn't the first clue. Chapter 5 said that each frame of `factorial` took up 32 bytes, “including its return address”. Chapter 7 found a canary behind the variables of `main`. And in chapter 11, the 16-byte nodes were 32 bytes apart on the heap. All of that was in memory, but the viewer didn't show it.

## The question

What is there in a frame besides the variables? How does a function know where it has to go back to? And what does `malloc` write down next to each block so that it knows the block's size when the `free` arrives?

## The idea

On x86-64, the stack grows toward the low addresses, and each frame has a fixed point: the **`rbp`** register. The variables are below it, at `rbp−4`, `rbp−8`… And at the top of the frame there are two 8-byte words that aren't variables:

- at `rbp+8`, the **return address**: the `call` instruction leaves it on the stack when it makes the call, and it is where the program goes on when the function ends;
- at `rbp`, the caller's **saved `rbp`**, used to get its frame back on return.

The heap also stores more than you ask for. In front of each block, `malloc` writes a **header** of 8 bytes with the size of the whole chunk, which is always a multiple of 16. And when you free a block, its first bytes are used to store the address of the next free block.

## Building it

In this chapter, the viewers have something extra. Below the variables, each frame is shown **on the inside**: word by word, 8 bytes at a time, from the lowest address up to the return address. Each word says whose it is: a variable's, the canary's, the saved `rbp`, the return address, or nobody's (“unused”). And each block on the heap shows its header.

In the drawing, the newest frame is at the top, and the addresses **grow downward**: the bottom of a frame is the highest part in memory.

### 1 · A frame on the inside

:::{tip} Predict
`main` calls `sum`. When `sum` ends, how does the processor know that it has to go on at line 10 of `main`, and not at another one?
:::

```c
#include <stdio.h>

int sum(int a, int b) {
    int s = a + b;
    return s;
}

int main(void) {
    int x = 3;
    int r = sum(x, 4);
    printf("%d\n", r);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/20-pila-1.json","config":{"dentro":true,"etiqueta":"frame on the inside","idea":"At the end of each frame are the caller's rbp and the return address. That is how the function knows where to go back to.","titulo":"What a frame stores"}}
```

Look at the frame of `sum` when it appears. It has five words, 40 bytes:

- at `rbp−24`, `a` and `b`, both in the same word;
- at `rbp−16`, a word that belongs to nobody;
- at `rbp−8`, `s`;
- at `rbp`, the saved `rbp`: `0x7fffffffecd0`, that of `main`;
- at `rbp+8`, the return address: `0x555555555189`, which is halfway through line 10 of `main`.

The return address doesn't point to the beginning of line 10, but to the instruction after the `call`: the one that stores in `r` what `sum` returns. When the function ends, `ret` takes it off the stack and the processor goes on from there.

The frame of `main` is the same: it too has its saved `rbp` and its return address, which points to the C library. `main` isn't the first function to run: it is called by glibc's startup code, and when `main` ends, the program goes back there.

:::{note} Below the end of the stack
`sum` doesn't call any other function, and GCC takes advantage of that: it doesn't move `rsp`, the register that marks the end of the stack, so `a`, `b` and `s` are below it. It can do so because the x86-64 ABI reserves the 128 bytes below `rsp`, the **red zone**: nothing that happens outside the program, such as a signal, touches them. `main`, which does make calls, reserves its 16 bytes with `sub $0x10,%rsp`.
:::

### 2 · A function that calls itself

:::{tip} Predict
`factorial(3)` calls itself until it gets to 1. How far apart will its frames be? Where will the return address of each one point?
:::

```c
#include <stdio.h>

int factorial(int n) {
    if (n <= 1)
        return 1;
    return n * factorial(n - 1);
}

int main(void) {
    int f = factorial(3);
    printf("%d\n", f);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/20-pila-2.json","config":{"dentro":true,"etiqueta":"recursion","idea":"Each call to factorial puts its frame 32 bytes lower. The saved rbp in each frame points to the one below: they form a chain up to main.","titulo":"A chain of frames"}}
```

With three frames of `factorial` on the stack, their `rbp` are `0x7fffffffecb0`, `0x7fffffffec90` and `0x7fffffffec70`: each one 32 bytes lower than the previous one. They are the 32 bytes from chapter 5, now in view: `n`, an unused word, the saved `rbp` and the return address.

Follow the saved `rbp`. The one in each frame points to the frame below it, and the last one points to the frame of `main`: it is a **chain** that goes through the whole stack, from frame to frame, up to `main`.

The return addresses tell the story too. The one in the first `factorial` leads to `main`, to line 10. The other two lead to line 6 of `factorial`, halfway through `n * factorial(n - 1)`: when the inner call returns, there is still a multiplication to do.

### 3 · The secret, on the inside

:::{tip} Predict
It is the program from chapter 19. Why does the frame of `peek` land right where the one of `hide` was?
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
{"archivo":"datos/trazas/20-pila-3.json","config":{"dentro":true,"etiqueta":"the same spot","idea":"main calls hide and peek from the same height of the stack, so their frames take up the same spot. The bytes of secret are still there.","titulo":"The secret in hide, on the inside"}}
```

Both functions are called by `main`, and at the moment of each call the stack ends at the same place. So the frame of `peek` starts where the one of `hide` started: both have their `rbp` at `0x7fffffffecc0`, and both save the same `rbp` of `main`. Only the return address changes: `hide` goes back to just after the call on line 14, and `peek` to just after the one on line 15.

When `hide` ends, nobody clears its frame: its last two instructions, `leave` and `ret`, only change registers, such as `rsp` and `rbp`, and the bytes stay as they were. `x` is at `rbp−4`, as `secret` was, and it reads the 42.

### 4 · The canary and alignment

:::{tip} Predict
`greet` has an array of 8 `char`s. Where will GCC put the canary: before or after `copy`?
:::

```c
#include <stdio.h>
#include <string.h>

void greet(const char *name) {
    char copy[8];
    strcpy(copy, name);
    printf("Hello, %s\n", copy);
}

int main(void) {
    greet("Ana");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/20-pila-4.json","config":{"dentro":true,"etiqueta":"canary","idea":"The canary is between the array and the saved rbp: to get to the return address from copy, you have to overwrite it first.","titulo":"A canary before the way back"}}
```

The canary is at `rbp−8`, right after `copy` and right before the saved `rbp` and the return address. A `strcpy` that goes past the end of `copy` writes toward the high addresses, and overwrites the canary first. On the way out, `greet` compares the canary with the original, and if it isn't the same, it aborts before the `ret`: before it jumps to a return address that would no longer be its own.

Its first byte is always `00`, because glibc sets it to zero. The other 7 are random, different on each run, and that is why the viewer doesn't show them. With that zero in front, a `printf` or a `strcpy` that read `copy` without its final zero stop there before they get to the random bytes.

Only `greet` has a canary: `main` has no arrays, and Ubuntu's GCC (`-fstack-protector-strong`) only protects functions with arrays or with variables whose address is used.

There is one word left, unused, at `rbp−32`. The frame of `greet` reserves 32 bytes, even though `name`, `copy` and the canary only need 24, because the x86-64 ABI asks that, right before each `call`, `rsp` be a multiple of 16. That is why functions that call others always reserve a multiple of 16.

### 5 · The header of each block

:::{tip} Predict
12, 24, 25 and 100 bytes are requested. How far apart will the blocks be on the heap?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    char *a = malloc(12);
    char *b = malloc(24);
    char *c = malloc(25);
    char *d = malloc(100);
    printf("%td %td %td\n", b - a, c - b, d - c);
    free(a);
    free(b);
    free(c);
    free(d);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/20-pila-5.json","config":{"dentro":true,"etiqueta":"headers","idea":"Each block has 8 bytes in front of it with the size of the whole chunk: what you asked for plus 8, rounded up to a multiple of 16, and never less than 32.","titulo":"What malloc writes down"}}
```

It prints `32 32 48`. Each block has in front of it, in the 8 bytes before its address, a header: `0x21` for the first two, `0x31` for the third and `0x71` for the fourth. The number is the size of the whole **chunk**, header included, and the rule is simple:

- 8 is added to what you asked for, for the header;
- it is rounded up to a multiple of 16;
- it never goes below 32.

With 12 and with 24 you get 32: both fit in the same size, and a block of 12 really has 24 usable bytes. With 25 it no longer fits in 32, and you get 48. With 100, 112 (`0x70`).

Since the size is a multiple of 16, its lowest 4 bits are always 0, and glibc uses 3 of them as flags. The 1 in `0x21` is the **P** flag: the previous chunk is in use. To read the size, glibc clears the flags with a mask, `& ~7`, as in chapter 18.

Why is the first block at `0x5555555592a0`, and not at the beginning of the heap? Because the beginning is taken up by glibc's own bookkeeping: a table of 656 bytes (`0x290`) that is reserved with the first `malloc` (exercise 3).

::::{div}
:class: afondo
### 6 · What `free` leaves behind

:::{tip} Predict
`a` and then `b` are freed, both of 16 bytes. Then two more blocks of the same size are requested. Which one does each of them get?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *a = malloc(16);
    int *b = malloc(16);
    free(a);
    free(b);
    int *c = malloc(16);
    int *d = malloc(16);
    printf("%d %d\n", c == b, d == a);
    free(c);
    free(d);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/20-pila-6.json","config":{"dentro":true,"etiqueta":"tcache","idea":"free doesn't give the block back to the system: it puts it first in a list of free ones. The next malloc of the same size takes the last one that went in.","titulo":"A list of free blocks"}}
```

It prints `1 1`: `c` gets `b`'s block, and `d` gets `a`'s: the reverse of the order in which they were freed.

`free` doesn't give the chunk back to the system. glibc keeps it in the **tcache**, a list of free chunks for each size (64 lists, with at most 7 chunks each). The list is used as a stack (chapter 12): the last one in is the first one out. That is why `c` gets the last one freed.

The list is stored inside the free blocks themselves. When `b` is freed, its first 8 bytes are used to store the address of the next free one, `a`. Those of `a` store 0 (scrambled, as you will soon see): it is the last one. And `malloc` doesn't clear them when it hands out the block: when `c` gets the block of `b`, its first bytes are still `f9 c7 00 00 50 55 00 00`, which are read as 51193 and 21840. The viewer shows that address, but in memory it isn't stored as it is; it is scrambled: since version 2.32, glibc stores the address mixed (with an exclusive or, `^`) with the address of the block itself shifted by 12 bits, so that a program that goes past the end of a block can't put an address of its choice there (exercise 8). The bytes `f9 c7 00 00 50 55 00 00` in `c` are just that: `0x55500000c7f9` is `0x5555555592a0`, the address of `a`, scrambled with that of `b`. While the block is free, its next 8 bytes hold a random mark that glibc uses to detect the double `free` from chapter 10.

### 7 · Big blocks

Not all blocks come from the heap. From 128 KiB (131,072 bytes) up, if it has no free chunk that will do, `malloc` asks the system for the memory directly, with the `mmap` call, and gives it back whole with `munmap` when you free it. With 200,000 bytes, the header is `0x31002`: a chunk of 200,704 bytes, 49 pages of 4096, with the **M** flag (2), for `mmap`. With 100,000, the header is `0x186b1`, and the block comes from the heap like the others (exercise 6). The 128 KiB limit is only the starting point: glibc can raise it as it goes along.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Who remembers where to go back to | The return address, on the stack | Python keeps its own frames, and `f_back` points to the caller's | As in C: the return address, on the stack |
| Too many calls | `SIGSEGV`, when the stack runs out | `RecursionError: maximum recursion depth exceeded`, at 1000 | It aborts: `has overflowed its stack` |
| Asking for memory | `malloc`, with its header | Objects of up to 512 bytes, with its own allocator (*pymalloc*); bigger ones, with `malloc` | `Box` and `Vec`, with the global allocator: here, glibc's `malloc` |

Checked with GCC 15.2, glibc 2.39, Python 3.13 and Rust 1.97. In Python, `sys._getframe().f_back.f_code.co_name` inside `sum` gives `main`, and `sys.getrecursionlimit()` gives 1000. In Rust, the documentation says that the default allocator is unspecified; but a `Box` of 24 bytes has `0x21` in front of it and one of 100, `0x71`: it is glibc's `malloc`.
:::

## Connections

- The project in chapter 27 is writing your own `malloc`: with a header in front of each block, sizes rounded up to 16 with a mask and a list of free ones stored inside the blocks themselves, like the tcache.
- Chapter 22 uses `gdb`, the same tool that reads these frames for the viewer: its `backtrace` command shows the stack of frames, from the most recent call to `main`.

## What is still missing

Everything in this chapter was seen with `-O0`, where GCC translates each line as it is: each variable has its place in the frame, each function saves its `rbp`. With `-O2`, many variables never get to memory, and the call to `sum` can disappear. What exactly does the optimizer do with a program? That is chapter 21, *What the optimizer does*.

## Exercises

1. **How far down does the stack go?** The function `descend(int n, uintptr_t before)` has a variable, `uintptr_t here = (uintptr_t) __builtin_frame_address(0)`, which is its `rbp`, and it calls itself with `descend(n - 1, here)`. If it prints `before - here` each time, what number do you get?

2. **Chunk sizes.** With the rule from section 5, which header do blocks of 1, 24, 25, 40, 100 and 1000 bytes have? How many usable bytes does each one have? Check it with `malloc_usable_size`, from `<malloc.h>`, and with `size_t header(void *p) { return ((size_t *) p)[-1]; }`.

3. **The beginning of the heap.** `sbrk(0)`, from `<unistd.h>`, gives the address where the program's memory ends, which before the first `malloc` is where the heap will start. Store it in `start`, ask for a block of 1 byte and print `p - start`. What does it give? Which header is there at `start + 8`?

4. **Three in the tcache.** Ask for three blocks of 16 bytes, `a`, `b` and `c`, free them in that order and ask for another three, `x`, `y` and `z`. Which old block does each one get?

5. **Without a canary.** The program in section 4 with `greet(argv[1])`: run it with 40 letters `A`. What happens? Compile it with `-fno-stack-protector` and do it again. What changes, and why?

6. **Big or small.** Ask for 100,000 bytes and 200,000 bytes and print their headers. Where does each one come from? Check it with `strace -e trace=mmap,munmap`.

::::{div}
:class: afondo
7. **Overwriting a header.** `a` and `b` are blocks of 16 bytes, one after the other, and `a` is an `int *`. A loop sets `a[0]` to `a[7]` to 0. Then `b` is freed. What happens?

8. **Decoding the tcache.** Free `a` and then `b`, of 16 bytes, and copy the first 8 bytes of `b` with `memcpy` into a `uintptr_t raw`. Is `raw` the address of `a`? And `raw ^ ((uintptr_t) b >> 12)`? (Reading a freed block is the mistake from chapter 10: here it is only done to have a look, and the addresses are stored before the `free` calls.)
::::

## Answers

1. 48 every time. The frame of `descend` has `n`, `before` and `here`, which with the padding take up the 32 bytes it reserves with `sub $0x20,%rsp`, plus the saved `rbp` and the return address: 48, a multiple of 16.
2. 1 and 24: header `0x21`, a chunk of 32, 24 usable. 25 and 40: `0x31`, a chunk of 48, 40 usable. 100: `0x71`, 112, 104 usable. 1000: `0x3f1`, 1008, 1000 usable. The usable bytes are always the chunk minus 8: what the header takes up.
3. 672. At `start + 8` is the header `0x291`: a chunk of 656 bytes (`0x290`), with the P flag. It is the tcache's table: 64 counters of 2 bytes and 64 addresses of 8, 640 bytes, which with the rule from section 5 make a chunk of 656. The chunk of the 1-byte block starts right after it, at 656, and its address is 16 bytes further on, at 672: each chunk starts 16 bytes before its address, with 8 bytes that are really used by the chunk in front (that is why a chunk of 32 gives 24 usable ones) and the 8 of the header. Outside the viewer, the addresses change on each run, but the difference doesn't.
4. `x` gets `c`'s, `y` gets `b`'s and `z` gets `a`'s: it prints `c b a`. In the tcache, the last one in is the first one out.
5. With the canary: `*** stack smashing detected ***` and `SIGABRT` (code 134). Without a canary: `SIGSEGV` (code 139). The 40 `A` run over the saved `rbp` and the return address. Without a canary to detect it, `ret` tries to jump to `0x4141414141414141` (`41` is `A`), which isn't even a valid address, and the processor stops right there. With a canary, the program stops before the `ret`.
6. 100,000: `0x186b1`, a chunk of 100,016 bytes on the heap (P). 200,000: `0x31002`, a chunk of 200,704 with the M flag. `strace` shows `mmap(NULL, 200704, …)` when it is requested and `munmap(…, 200704)` when it is freed.

::::{div}
:class: afondo
7. `a` has 24 usable bytes: `a[0]` to `a[5]`. `a[6]` and `a[7]` are the 8 bytes after them, the header of `b`, which ends up as 0. When `b` is freed, glibc reads a chunk of size 0, sees that it can't be, prints `free(): invalid pointer` and stops the program with `SIGABRT`. Neither GCC nor the program warns you when the write happens: the error shows up later, far from where it was made.
8. `raw` isn't `a`: it prints `0 1`. Decoded with `^ ((uintptr_t) b >> 12)`, it is. It is glibc's scrambling (*Safe-Linking*): it depends on where each block is, and outside a debugger that changes on each run. To write into a free block an address that `malloc` will end up returning, you have to know where the block is.
::::
