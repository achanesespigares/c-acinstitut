---
title: How to read this book
---

Every chapter follows the same path, that of the genetic-constructive method:

1. An everyday **starting point**.
2. The **question** that makes it general.
3. The smallest **idea** that holds it up.
4. **Building it** with code.
5. The **connections** with other topics.
6. **What is still missing**: something the chapter leaves open, which leads to the next one.

## The two routes

Whatever isn't essential goes in sections marked **In depth**, with a black label and a line down the left side. If you follow the core route, you can hide them with the switch at the beginning of each chapter. That way, what you read never skips a step.

```{anywidget} ../widgets/rutas.mjs
{}
```

:::{div}
:class: afondo
This is an “In depth” section. If you choose the core route, it disappears from the page.
:::

## The viewers

Below the key programs there is a viewer. This is how you use it:

- **Step ▶** moves forward one line; **◀** goes back; **Play** moves on by itself.
- In the **program**, the arrow marks the line that is about to run. It hasn't run yet: what you see in memory is what is there just before.
- The **memory** has two parts. The **stack** has one **frame** for each function that is running, with its variables. The one on top belongs to the function that is running right now; the ones below wait for it to finish. The **heap** has the blocks of memory the program has asked for.
- Each variable shows its **type**, its **value**, its **address** (where it is) and its **bytes**, just as they are in memory. A variable that hasn't been declared yet appears in gray: it already has its spot, but what is in it is left over from before. If a variable holds an address, an arrow says what it points to.
- The **terminal** shows the command that compiles the program, what GCC says and what the program prints. It is what you'll see on your own computer.
- Below the program, a sentence tells you what has changed at each step.

## Checked with GCC

All the code in the book has been compiled with **GCC 15** on Linux (Ubuntu 24.04, on an x86-64 processor) and run for real. Every time the original Spanish edition changes, GitHub installs GCC and gdb, the GNU debugger, and compiles and runs all the programs again. The programs in this English edition are the same ones with their names translated, compiled and run with the same tools. gdb stops the program after each line and copies the stack, the heap and what it has printed. The viewers don't calculate anything: they only show what gdb has seen. The addresses and the bytes are the ones from that run. On your computer they will be different, but the story is the same.

## The same idea in three languages

Some chapters have a box with the same problem solved in C, in Python and in Rust. Python is the language that hides memory. Rust is the language that leaves it in view, as C does, but its compiler makes sure you don't misuse it. The box lets you see what is particular to C and what decisions each language makes.

## Your own programs

In the [Lab](lab.md) you can run the programs in the book, change them or write your own, and watch them with the same viewer, without installing anything. When it compiles, it says the same as GCC, and it explains each error and each warning in plain English.
