---
title: Mirar y ver · C
subtitle: how your code thinks
---

A book for learning C by watching how each program thinks: line by line, with its memory in view. (*Mirar y ver* is Spanish for “to look and to see”.) It is the eighth in the collection, after the ones on [Python](https://python.antonychanes.com/en/), [R](https://r.antonychanes.com/en/), Julia, SageMath, Lean 4, MATLAB and [SQL](https://sql.antonychanes.com/en/), and it is made with the same method. Each idea starts from an everyday situation, is built with code and is checked by watching it run.

C is the language underneath nearly everything. The Python and R interpreters, PostgreSQL and the Linux kernel are written, for the most part, in C. And in C there is nothing that hides memory from you. Each variable takes up a few bytes in a particular place, with an address. A pointer is an address stored in another variable. If you ask for memory, you have to give it back. That is why this book shows what the others leave behind the curtain: **the stack**, with a frame for each function call, and **the heap**, with the blocks the program asks for.

The whole book uses **GCC 15**, the GNU project's C compiler, with the latest standard C, C23.

## One book, two routes

Like the IB programs, with their standard level and their higher level, this book has **two routes** that live side by side on the same pages.

- The **core route** is the one everyone follows: the idea with a worked example, the program shown line by line and the exercises. It works for class and for learning on your own.
- The **In depth** sections carry a black label. They explain what the compiler and the system do on the inside, and how professionals work with C. You can skip them without losing the thread.

Choose your route here. The whole book remembers your choice, and you can change it whenever you like from any chapter.

```{anywidget} ./widgets/rutas.mjs
{}
```

## What is in it

Twenty-seven chapters: five parts and two projects at the end, counting the words of the whole of *Don Quixote* and writing your own `malloc`. Start with [How to read this book](chapters/00-how-to-read.md).

| Part | Chapters |
|---|---|
| I · First steps | [Compiling and running](chapters/01-compiling.md) · [Variables and types: each value takes up bytes](chapters/02-variables.md) · [Expressions and conversions](chapters/03-expressions.md) · [Deciding and repeating](chapters/04-deciding-and-repeating.md) · [Functions and the stack](chapters/05-functions.md) |
| II · Memory | [Addresses and pointers](chapters/06-pointers.md) · [Arrays and pointer arithmetic](chapters/07-arrays.md) · [Strings: a zero at the end](chapters/08-strings.md) · [`struct`, `union` and how they are laid out](chapters/09-struct.md) · [`malloc`, `realloc` and `free`](chapters/10-malloc.md) |
| III · Data structures | [Linked lists](chapters/11-linked-lists.md) · [Stacks and queues](chapters/12-stacks-and-queues.md) · [Binary trees](chapters/13-trees.md) · [Hash tables](chapters/14-hash-tables.md) · [Function pointers: `qsort` and `bsearch`](chapters/15-qsort.md) · [Files](chapters/16-files.md) |
| IV · C on the inside | [From code to executable](chapters/17-executable.md) · [Bits and bytes](chapters/18-bits.md) · [Undefined behavior](chapters/19-undefined-behavior.md) · [The stack and the heap on the inside](chapters/20-stack-and-heap.md) · [What the optimizer does](chapters/21-optimizer.md) |
| V · Working like a professional | [Debugging with gdb](chapters/22-gdb.md) · [Sanitizers and Valgrind](chapters/23-sanitizers.md) · [Testing a C program](chapters/24-testing.md) · [Performance: the cache and measuring](chapters/25-performance.md) |
| Projects | [Counting the words of a public-domain book](chapters/26-words.md) · [Writing your own `malloc`](chapters/27-your-malloc.md) |

And the [Lab](chapters/lab.md), for writing your own programs and watching them think in the browser, with an interpreter made for this book and checked against GCC. When it compiles, it tells you the same as GCC and explains it in plain words.

:::{note} How to cite this book
Chanes Espigares, A. (2026). *Mirar y ver · C · cómo piensa tu código* (version 0.1.0). AC Institut. [https://doi.org/10.5281/zenodo.25641602](https://zenodo.org/records/25641602)

That reference is for the original Spanish edition; you're reading its English translation. The version cited is stored on Zenodo and doesn't change. To recommend the book, use [https://doi.org/10.5281/zenodo.25641600](https://zenodo.org/records/25641600), which always leads to the latest one.
:::

:::{note} License
Text, diagrams and design: [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.en) © Antonio Chanes Espigares. In addition, the example programs in the book may be freely copied, changed and shared for learning or teaching.
:::
