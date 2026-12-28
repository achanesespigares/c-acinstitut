---
title: Debugging with gdb
subtitle: Stopping the program and asking it questions
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

All the viewers in the book are made with the same instrument. Underneath, each one is a session of **gdb**, the GNU debugger: a program that runs another one, stops it where you say and lets you look inside. The insides of the frames in chapter 20, the globals in chapter 17, the heap in chapter 10… it was gdb that answered all those questions.

Now you are going to use it yourself. You can see your own programs in the [Lab](lab.md), as long as its interpreter knows how to run them. gdb works with all of them, and also with real programs, which have many files and libraries.

## The question

A program gives a result that isn't right, or crashes with a `Segmentation fault`. How do you find the mistake without filling the program with `printf`? How do you stop just before the suspicious line? And how do you find out who has changed a variable that nobody should touch?

## The idea

gdb runs your program like a passenger who can ask the bus to stop. You give it commands on its own line, the one that starts with `(gdb)`:

- **where to stop**: `break` puts a **breakpoint** on a line or on a function, and `watch` **watches** a variable and stops when it changes;
- **how to move on**: `run` starts the program, `next` runs one line, `step` goes into a function, `finish` comes out of it, `continue` goes on to the next breakpoint;
- **what to look at**: `print` calculates an expression with the values at that moment, `backtrace` shows the call stack, `x` shows the memory as it is.

For gdb to know which line each instruction comes from and where each variable is, the program is compiled with **`-g`**, which stores that information inside the executable. And with **`-O0`**, so that each variable is still in its place (chapter 21).

## Building it

The viewers in this chapter are of another kind: they are recorded gdb sessions, command by command. At the top is the program: the marked line is the one the program is about to run now, and a red dot on the left shows each breakpoint. Below, the terminal, with the commands and what gdb answers; what the program prints is in green. Press “Command ▶” to give the next one.

The sessions are real: they were recorded by gdb 15 with these programs, compiled with GCC 15. If you repeat them on your own computer, some addresses on the stack may be a little different, because they depend on the system's environment variables; to record them, all of these were removed (`unset environment`). Two lines about threads that gdb prints when it starts each program (“`[Thread debugging using libthread_db enabled]`”…) have also been removed, as they tell us nothing here.

### 1 · Stopping and asking

:::{tip} Predict
The grades are 7, 8, 9 and 9. What average does the program print?
:::

```c
#include <stdio.h>

int main(void) {
    int grades[4] = {7, 8, 9, 9};
    int sum = 0;
    for (int i = 0; i < 4; i++)
        sum = sum + grades[i];
    double average = sum / 4;
    printf("average = %.2f\n", average);
    return 0;
}
```

```{anywidget} ../widgets/gdb.mjs
{"archivo":"datos/gdb/22-gdb-1.json","config":{"etiqueta":"break · print","idea":"A breakpoint before the suspicious line, and print to try the calculations with the real values: the mistake is in the division.","titulo":"An average that isn't right","ordenes":["break 8","run","print sum","print grades","print sum / 4","print sum / 4.0","next","print average","continue"],"notas":{"1":"With the program not started yet, gdb only knows where line 8 will be inside the executable: <code>0x11c6</code> is the distance from its beginning. With the program running it will be <code>0x5555555551c6</code> (chapter 17).","2":"Lines 4 to 7 have already run, the whole loop included.","3":"33 = 7 + 8 + 9 + 9: the sum is right.","4":"gdb knows that <code>grades</code> is an array of 4 <code>int</code>, and shows the whole of it.","5":"<code>print</code> calculates as C does: between two <code>int</code>, the division is integer division, and 33 / 4 gives 8. There is the mistake.","6":"With <code>4.0</code>, the division is between <code>double</code>: 8.25, which is what you should get.","8":"<code>average</code> is a <code>double</code>, but it is 8: the division was done with integers before it was stored."}}}
```

The program prints `average = 8.00`, and the average of 7, 8, 9 and 9 is 8.25. Instead of guessing, you stop the program before line 8 and ask it. `print sum` gives 33, which is right. `print sum / 4` gives 8: gdb calculates expressions as C does, and in C, `33 / 4` with two `int`s is an integer division (chapter 3). With `4.0` you get 8.25. The mistake has been located without changing a single line of the program.

Notice what the marked line means: it is the **next** one that will run. When gdb stops at line 8, `average` doesn't have its value yet. And each `print` leaves its result with a name, `$1`, `$2`…, which you can use in another command: `print $3 * 2`.

### 2 · Going into a function and coming out

:::{tip} Predict
`step` and `next` run one line. On line 11, which calls `square`, how do they differ?
:::

```c
#include <stdio.h>

int square(int x) {
    int c = x * x;
    return c;
}

int sum_squares(int n) {
    int s = 0;
    for (int i = 1; i <= n; i++)
        s = s + square(i);
    return s;
}

int main(void) {
    printf("%d\n", sum_squares(3));
    return 0;
}
```

```{anywidget} ../widgets/gdb.mjs
{"archivo":"datos/gdb/22-gdb-2.json","config":{"etiqueta":"step · finish · backtrace","idea":"next goes over functions; step goes into them. backtrace shows who called whom, and finish ends the function and says what it returns.","titulo":"In and out of square","ordenes":["break sum_squares","run","next","next","step","backtrace","finish","next","info locals","delete","continue"],"notas":{"1":"With the name of a function, gdb stops at its first line with code of its own: line 9. Before it, the function has already prepared its frame (chapter 20).","5":"With <code>next</code>, the whole of <code>square</code> would have run without stopping, and gdb would have stayed in <code>sum_squares</code>.","6":"The addresses in <code>#1</code> and <code>#2</code> are the return addresses from chapter 20: where each function will go on when the one inside it ends.","8":"Line 11 ends: <code>s</code> is now 1. gdb goes back to the line of the <code>for</code>, which now does the <code>i++</code>.","9":"<code>n</code> isn't there: it is an argument, not a local variable. To see it, <code>info args</code>."}}}
```

`next` runs the whole line, with the functions it calls. `step` goes into the first function the line calls, if it belongs to the program: in `printf`, which belongs to the C library and has no debugging information, there are no lines to stop at, and `step` goes over it.

Inside `square`, `backtrace` shows the call stack, from the inside out: `#0` is `square`, with `x=1`; `#1`, `sum_squares`, stopped at line 11; `#2`, `main`, at line 16. It is the chain of frames from chapter 20, as told by gdb. And `finish` lets the current function run to its end: it goes back to line 11 and says what `square` has returned, 1, which it also stores in `$1`. The rest of the line, the addition and the assignment, hasn't been done yet.

### 3 · Stopping only when it matters

:::{tip} Predict
The temperatures are all negative, and the maximum is −1. What does the program print? And if you put a breakpoint on line 8, how many times does it stop?
:::

```c
#include <stdio.h>

int main(void) {
    int t[6] = {-3, -7, -1, -9, -2, -5};
    int max = 0;
    for (int i = 0; i < 6; i++)
        if (t[i] > max)
            max = t[i];
    printf("maximum = %d\n", max);
    return 0;
}
```

```{anywidget} ../widgets/gdb.mjs
{"archivo":"datos/gdb/22-gdb-3.json","config":{"etiqueta":"condition","idea":"A breakpoint that is never reached is a clue too. With a condition, gdb only stops on the pass that matters.","titulo":"A maximum of 0 degrees","ordenes":["break 8","run","break 7 if i == 2","run","print t[i]","print max","print t[i] > max","info breakpoints","continue"],"notas":{"2":"Breakpoint 1 has never been reached: line 8 hasn't run even once. So <code>t[i] > max</code> hasn't been true on any pass.","3":"With the program already loaded once, gdb knows the real address of line 7: <code>0x5555555551be</code>.","4":"<code>run</code> starts the whole program again. At line 7, gdb has checked the condition for <code>i</code> equal to 0 and 1, and hasn't stopped.","5":"−1, the real maximum.","6":"<code>max</code> started at 0, and no number in <code>t</code> is greater than 0.","7":"In C, false is 0. The mistake is on line 5: <code>max</code> should start at <code>t[0]</code> (exercise 4).","8":"Breakpoint 1 doesn't say <code>breakpoint already hit</code>: it has never been reached. Number 2 has, once, and it carries its condition."}}}
```

The breakpoint on line 8 is never hit: the program ends without stopping. That already tells you something: `max = t[i]` hasn't run even once, so the comparison on line 7 was false on every pass.

To see why, you don't need to stop six times at line 7. With **`break 7 if i == 2`**, gdb checks the condition every time the program gets to line 7, and only stops when it is true: on the pass for `t[2]`, which is −1. `print t[i] > max` gives 0, false: −1 isn't greater than 0. The mistake isn't in the comparison, but in the value `max` starts with.

### 4 · Where it crashes

:::{tip} Predict
The second call to `last` gets an empty list, `NULL`. At which line will the program crash?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct node {
    int value;
    struct node *next;
};

struct node *new_node(int value, struct node *next) {
    struct node *n = malloc(sizeof *n);
    if (n == NULL)
        exit(1);
    n->value = value;
    n->next = next;
    return n;
}

int last(struct node *list) {
    struct node *p = list;
    while (p->next != NULL)
        p = p->next;
    return p->value;
}

int main(void) {
    struct node *a = new_node(10, new_node(20, NULL));
    printf("last: %d\n", last(a));
    struct node *empty = NULL;
    printf("last: %d\n", last(empty));
    return 0;
}
```

```{anywidget} ../widgets/gdb.mjs
{"archivo":"datos/gdb/22-gdb-4.json","config":{"etiqueta":"SIGSEGV","idea":"No breakpoints: run, and wait for it to crash. gdb stays at the line that fails, with the program alive, and backtrace says how it got there.","titulo":"The empty list","ordenes":["run","backtrace","print p","print p->next","frame 1","info locals","kill"],"notas":{"1":"Before crashing, the program printed <code>last: 20</code>: the first call went well.","2":"<code>last</code> was called by <code>main</code> from line 29, with <code>list=0x0</code>: it is the second call.","3":"<code>p</code> is NULL.","4":"<code>next</code> is 8 bytes after the beginning of the node (chapter 11). Reading <code>p->next</code> with <code>p</code> NULL is reading address 8, which belongs to nobody: that is what line 20 has done.","6":"<code>a</code> points to the first node of the good list; <code>empty</code> is NULL, and it is what was passed to <code>last</code>."}}}
```

Without gdb, the program prints `last: 20` and dies with `Segmentation fault`, without saying where. With gdb, `run` is enough: when the `SIGSEGV` signal arrives, gdb doesn't let the program die, but stops it at the instruction that fails, on line 20. `backtrace` says how it got there: from `main`, at line 29, with `list=0x0`.

`print p->next` answers `Cannot access memory at address 0x8`: with `p` at NULL, `p->next` is at address 0 + 8, because `next` is 8 bytes after the beginning of the node. That address belongs to nobody, and reading it is what crashed the program. `frame 1` switches to the frame of `main` without moving the program, to look at its variables. The fix: `last` should check whether the list is empty before going into the loop.

### 5 · Who changed this

:::{tip} Predict
`main` sets `total` to 25 and calls `clear`, which only touches `grades`. What does the program print?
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

```{anywidget} ../widgets/gdb.mjs
{"archivo":"datos/gdb/22-gdb-5.json","config":{"etiqueta":"watch","idea":"watch stops the program when a variable changes, whoever changes it: even a line that doesn't name it.","titulo":"A total that clears itself","ordenes":["watch total","run","continue","backtrace","print i","print n","print &grades[3]","print &total","delete","continue"],"notas":{"1":"<code>total</code> is global: it can be watched before the program starts.","2":"The first change is the expected one: line 12, <code>total = 25</code>.","3":"This one wasn't expected: <code>total</code> becomes 0 inside <code>clear</code>, which doesn't name it. The instruction that wrote it is the one in <code>grades[i] = 0</code>, line 8; gdb marks line 7 because the next thing is the <code>i++</code>.","5":"<code>i</code> is 3: line 8 has just written to <code>grades[3]</code>, which doesn't exist.","7":"The address of <code>grades[3]</code> has another name: <code>&lt;total&gt;</code>.","8":"It is the same one. <code>grades</code> and <code>total</code> are next to each other in <code>.bss</code> (chapter 17), and <code>grades[3]</code> lands on top of <code>total</code>. The mistake is the <code>&lt;=</code> on line 7.","10":"That is why it prints <code>total = 0</code>."}}}
```

The program prints `total = 0`, and no line in `clear` names `total`. Searching the code for whoever writes it is no use. **`watch total`** does the job: gdb stops the program every time `total` changes, whoever changes it. The watching is done by the processor itself (`Hardware watchpoint`), so the program doesn't run any slower.

The second stop is the one that matters: `total` goes from 25 to 0 inside `clear`, with `i` equal to 3. `grades` has 3 elements, from 0 to 2, and the loop goes up to `i <= n`, that is, up to `grades[3]`. `print &grades[3]` confirms it: that is the address of `total`. The two globals are next to each other in memory, and writing one past the end of `grades` is writing to `total`. It is undefined behavior (chapter 19): this is what happened on this computer, but C promises nothing.

::::{div}
:class: afondo
### 6 · Memory through gdb's eyes

:::{tip} Predict
`n` is 258. Which four bytes are there in its place, and in what order?
:::

```c
#include <stdio.h>

int sum(int a, int b) {
    int s = a + b;
    return s;
}

int main(void) {
    char name[] = "Ana";
    int n = 258;
    printf("%s %d\n", name, sum(n, 1));
    return 0;
}
```

```{anywidget} ../widgets/gdb.mjs
{"archivo":"datos/gdb/22-gdb-6.json","config":{"etiqueta":"x · info frame","idea":"x shows the memory without looking at types, the way you ask for it: text, bytes, integers or addresses. With it you can see what the viewers in chapter 20 were drawing.","titulo":"Bytes, text and addresses","ordenes":["break sum","run","up","x/s name","x/4xb &n","x/dw &n","down","x/2ag $rbp","info frame","continue"],"notas":{"3":"<code>up</code> goes up one frame: to <code>main</code>, the function that called <code>sum</code>.","4":"<code>x/s</code> reads bytes up to the 0 and shows them as text.","5":"Four bytes (<code>4</code>, <code>b</code>) in hexadecimal (<code>x</code>): <code>02 01 00 00</code>. 258 is <code>0x102</code>, with the least significant byte first (chapter 2).","6":"The same bytes, read as a 4-byte integer (<code>w</code>) in decimal (<code>d</code>): 258.","8":"Two 8-byte words (<code>g</code>) from <code>rbp</code>, as addresses (<code>a</code>): the saved <code>rbp</code> of <code>main</code> and the return address, <code>&lt;main+56&gt;</code>, 56 bytes after the beginning of <code>main</code>. They are the two words at the top of the frame from chapter 20.","9":"The same thing, as told by gdb: <code>saved rip</code> is the return address, and it is stored at <code>0x7fffffffecb8</code>, right above the saved <code>rbp</code>, at <code>0x7fffffffecb0</code>."}}}
```

`print` shows values according to their type. **`x`** (short for *examine*) doesn't look at types: it shows the memory from an address on, in the format you ask for. You write `x/nfu address`: `n` is how many, `f` is the format (`x` hexadecimal, `d` decimal, `s` text, `a` address) and `u` is the size of each one (`b` 1 byte, `h` 2, `w` 4, `g` 8). `x/4xb &n` gives `02 01 00 00`, the bytes of 258 in the order in which they are (chapter 2). And `x/2ag $rbp`, in the frame of `sum`, gives the two words at the top of the frame from chapter 20: the saved `rbp` of `main` and the return address, which gdb translates to `<main+56>`.

`up` and `down` switch frames, like `frame 1` in section 4. And `$rbp` is the `rbp` register of the chosen frame: gdb lets you use registers in expressions with a `$` in front.

### 7 · gdb without typing

All gdb commands can be given from the command line, without opening the session: with `-batch`, gdb runs the commands in each `-ex`, in order, and ends.

```
gdb -batch -ex run -ex backtrace ./program
```

With the program in section 4, it prints the signal and the call stack, and ends (exercise 8). That is how the checks for this chapter are run. And that is how the whole book is made: the traces in the viewers are recorded by a Python program that runs **inside** gdb, with its Python interface, and that after each line asks about the stack, the heap and the variables.

For debugging your own programs, one last recommendation from the GCC manual: if `-O0` is slow, compile with **`-Og`** and `-g`, which only optimizes what doesn't get in the debugger's way (chapter 21).
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| The debugger | gdb (or lldb), with the program compiled with `-g` | pdb, which comes with Python: `python3 -m pdb program.py`, or `breakpoint()` where you want to stop | gdb or lldb, compiling with `-g`; `rust-gdb` is gdb with what it needs to show Rust's types |
| Seeing a list of 3 numbers | `print v` | `p v` | With `rust-gdb`, `Vec(size=3) = {1, 2, 3}`; with plain gdb, the `Vec` on the inside (pointer, capacity, `len: 3`) |
| The call stack | `backtrace`: the most recent call, at the top (`#0`) | `where`: the most recent, at the bottom | `backtrace`, as in C |
| A serious error | `SIGSEGV`: gdb stops at the line that fails | An exception: `python3 -m pdb` stops at the line that raises it, with the variables at hand | A *panic* prints the message and the line; with `RUST_BACKTRACE=1`, the call stack too |

Checked with gdb 15, Python 3.13 and Rust 1.97. In Python, `average([])` with `sum(grades) / len(grades)` raises `ZeroDivisionError`, and pdb stays at that line, with `grades` equal to `[]`.
:::

## Connections

- Chapter 20 drew the inside of the frames. `backtrace`, `frame`, `info frame` and `x/2ag $rbp` are the same information, asked for by hand.
- Chapter 19 warned that a memory error may go unnoticed. Here, `grades[3]` cleared `total` without breaking anything: only `watch` found it. Chapter 23 brings tools that watch **all** the accesses to memory at once.

## What is still missing

gdb is very good at finding where a program crashes, and who changes a variable, when you already know which variable to watch. But a memory error that breaks nothing, such as writing to `grades[3]` or reading a variable with no value, can happen a thousand times without anyone seeing it. What if the program itself warned you as soon as it touched a byte that isn't its own? That is chapter 23, *Sanitizers and Valgrind*.

## Exercises

1. **How many times?** With the program in section 2, enter `break square`, `run`, and `continue` twice. What is `x`? What does `info breakpoints` say?

2. **`next` or `step`.** With the program in section 2, stop at line 16 (`break 16`, `run`) and enter `next`. What does the program print and where does gdb stop? Do it again with `step`.

3. **Parentheses.** Stopped at line 8 of section 1, what do `print (double) sum / 4` and `print (double) (sum / 4)` give? Why?

4. **Trying the fix without compiling.** In section 3, stop at line 6 and enter `set var max = t[0]` before `continue`. What does the program print? What would you change in the code?

5. **`display`.** With the program in section 2, `break 11`, `run`, `display s`, `display i` and two `continue`. What does gdb show at each stop?

6. **`start`.** With the program in section 1, enter `start` and then `next`. At which line does `start` stop? Why not at line 4?

::::{div}
:class: afondo
7. **A watchpoint that expires.** With the program in section 2, `break sum_squares`, `run`, `watch s` and `continue` until it ends. What values does `s` take? What happens to the watchpoint when `sum_squares` ends?

8. **In batch mode.** Run the program in section 4 with `gdb -batch -ex run -ex backtrace ./program`. What does it print? What exit code does gdb end with?
::::

## Answers

1. `x` is 3: it is the third call to `square`. `info breakpoints` says `breakpoint already hit 3 times`: the breakpoint has been hit three times, once with `run` and twice with `continue`.
2. With `next`, gdb runs the whole of line 16: the program prints `14`, and gdb stops at line 17. With `step`, it goes into `sum_squares (n=3)`, at line 9: the first thing line 16 does is call `sum_squares`, to have the number it will pass to `printf`.
3. `8.25` and `8`. The cast comes before the division: in the first one, `(double) sum` is 33.0, and 33.0 / 4 is 8.25. In the second one, the parentheses make the integer division go first, 8, and then it is converted to `double`.
4. It prints `maximum = -1`. With `set var`, gdb changes the value of `max` in memory before the loop starts, and the program goes on with it. The fix in the code is the same: `int max = t[0];`.
5. At each stop, after the line, `1: s = 1` and `2: i = 2`, and then `1: s = 5` and `2: i = 3`. `display` shows the expressions again every time the program stops.
6. `start` sets a temporary breakpoint in `main` and starts the program: it stops at line 3, `int main(void) {`, and says so, `Temporary breakpoint 1`. It doesn't stop at line 4 because `main` has an array, and before it GCC puts the canary from chapter 7: those instructions belong to line 3. Compiled with `-fno-stack-protector`, without a canary, `start` stops at line 4. `next` also gets to line 4.

::::{div}
:class: afondo
7. `s` takes 0, 1, 5 and 14 (the first “old value” is leftovers from the stack). When `sum_squares` ends, gdb prints `Watchpoint 2 deleted because the program has left the block in which its expression is valid`: `s` is local, and outside its function it no longer exists. gdb stops at line 16 of `main`, and the program ends by printing `14`.
8. It prints `Program received signal SIGSEGV, Segmentation fault`, line 20 of `last` and the stack: `#0 … in last (list=0x0) at program.c:20` and `#1 … in main () at program.c:29`. gdb ends with code 0: the program crashed, but gdb's commands ran without an error.
::::
