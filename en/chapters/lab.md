---
title: Lab
---

Here you write your own programs and watch them think, with the same viewer as in the chapters. There are three places to run them, from the most convenient to the most complete. Start with the first one.

## 1 · In the browser

Choose an example from the book or write your own, and press **Run**. There is nothing to install: the program runs on this page.

```{anywidget} ../widgets/laboratorio.mjs
{"config":{"idea":""}}
```

There is no GCC in the browser. What runs your program is an **interpreter** made for this book: it reads the C, runs it on a memory made of bytes with the same addresses as the real program and shows it step by step, as gdb does. So you see the stack, the addresses and the bytes just as in the chapters.

An interpreter made by hand could be wrong without anyone noticing. That is why it is compared with GCC. Each program in the book is compiled with GCC 15 and followed with gdb. Then the interpreter runs it, and the two traces are compared step by step: the line, each frame on the stack, each variable with its address and its bytes, what the program prints and how it ends. The comparison is repeated every time the original Spanish edition changes, and it was also done with the English programs you see here.

It already runs all 122 programs in the book just as GCC does. It can do variables, expressions, decisions, loops, functions, pointers, arrays and strings, with `printf`, `<string.h>` and `<ctype.h>`; `struct`, `union`, `enum` and `typedef`; and the heap: `malloc`, `calloc`, `realloc` and `free` give the same addresses as Ubuntu's C library (glibc 2.39), and the freed blocks hold the same bytes. Global and `static` variables go in `.data`, `.bss` or `.rodata`, at the same addresses as with GCC. Function pointers work, and `qsort` and `bsearch` call your comparator in the same order as the C library. The only thing it doesn't know about function pointers is the address of each function's code, because it doesn't generate machine code: a function pointer is shown as **??**, with the name of the function it points to.

It also reads and writes files with `fopen`, `fprintf`, `fgets`, `fscanf`, `fread`, `fwrite`, `fseek` and `fclose`, with the buffer of each `FILE` like glibc's: you see what is waiting in it and when it reaches the disk. Each example comes with its folder, with the files it reads. What the person using the program would type (what `scanf`, `getchar` or `fgets` read from `stdin`) goes in the **Input** box.

When it compiles, it says exactly what GCC says, letter for letter. It gives GCC's errors: a missing `;`, a function without its `#include`, a misspelled name (with its “did you mean…?”), a `.` where `->` should go. And it gives the most frequent warnings from `-Wall -Wextra`: a variable that is unused or read with no value, a `printf` or a `scanf` with the wrong type, an `=` where you meant `==`, a signed number compared with an unsigned one, a `case` without a `break`, a function that may end without a `return`, a pointer used after `free` or a `strcpy` that doesn't fit. Besides, each error and each warning is explained in plain words, with its line: what GCC has seen, why it matters and how to fix it. It is checked with the programs in the book and with others made to set them off. If GCC gave a warning that the lab doesn't know yet, it wouldn't appear here: Compiler Explorer gives them all.

And it stops the program where the system would: at a division by zero, a null pointer, a read-only string, an array that goes past its end and overwrites the canary or freeing the same block twice.

When it gets to something it can't do, it stops and tells you what it is. It doesn't make up what would happen. It doesn't make up the memory that the program hasn't written to yet either, such as a variable declared with no value. In the real program that memory holds leftovers from before, different on each run. The lab shows it as **??**.

## 2 · In the cloud

If the lab stops, or you want the real compiler, use [Compiler Explorer](https://godbolt.org). It runs GCC on its servers, and from the browser you see the result and the machine code your program turns into.

The link below the lab's editor opens it with your program, with GCC 15.2 and with the options used in the book: `-Wall -Wextra -g -O0`. It compiles it, shows the machine code and runs it. What it doesn't have is the viewer.

## 3 · On your computer

To work as in the book, with gdb, Valgrind and the sanitizers, install GCC 15 on your computer.

- **Ubuntu 26.04**: `sudo apt install gcc-15 gdb valgrind`.
- **Ubuntu 24.04**: GCC 15 is in the Ubuntu Toolchain PPA, the same one used to check the book. Type `sudo add-apt-repository ppa:ubuntu-toolchain-r/test`, then `sudo apt update` and finally `sudo apt install gcc-15 gdb valgrind`.
- **macOS**: with [Homebrew](https://brew.sh), `brew install gcc@15`. The command is `gcc-15`, because plain `gcc`, on a Mac, is another compiler.
- **Windows**: install WSL, Linux inside Windows. Type `wsl --install` in PowerShell, opened as administrator, and then follow the steps for Ubuntu inside WSL.

Then compile and run as in the viewers:

```bash
gcc-15 -Wall -Wextra -g -O0 program.c -o program
./program
```

GCC 15 uses C23 without your having to ask for it.
