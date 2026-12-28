---
title: "Performance: the cache and measuring"
subtitle: How long a program takes, and why
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

Chapter 24 leaves the programs doing what they should, with tests that check it every time. There is another question left: how long they take. Chapter 21 gave part of the answer: with `-O2`, GCC does the same work with far fewer instructions.

But time doesn't depend only on instructions. Each piece of data the program reads has to come from memory, and memory is much slower than the processor. Of two programs with the same instructions, one can take five times as long as the other, just because of the order in which they read the data.

## The question

How do you measure how long a program takes without fooling yourself? Which part of the program takes up the time? Why does reading the same data in another order take a different amount of time? And what can whoever writes the program do about it?

## The idea

**Measuring** is looking at the clock before and after a piece of program. That is what `clock_gettime(CLOCK_MONOTONIC, &t)`, from `<time.h>`, is for: a clock that doesn't jump if someone changes the time on the computer. But each measurement comes out a little different, because the computer is doing other things at the same time.

**Counting** is another way of looking. **Cachegrind**, a Valgrind tool (chapter 23), runs the program while simulating the processor. It counts how many instructions each line runs and how many times a piece of data wasn't where it was expected to be. It is much slower than the program on its own, but its counts always come out the same.

What Cachegrind counts is the **cache**: a small, very fast memory, next to the processor, that keeps copies of the data used recently. When the program reads a piece of data that is in the cache, it is a **hit**, and it takes hardly any time. When it isn't, it is a **miss**: the processor waits for it to come from memory. The cache doesn't bring data one piece at a time, but in blocks of consecutive bytes, the **cache lines**, which nowadays are usually 64 bytes. Reading one `int` also brings the 15 next to it.

That is where the rule of this chapter comes from: a program goes fast if it uses data that is close together in memory, and if it goes back soon to the data it has just used.

## Building it

The viewers in this chapter show the program with two columns to the left of each line, which come from Cachegrind:

- **instr.**, the instructions that line has run.
- **L1**, the misses in the L1 data cache, the smallest and closest one: the times that a piece of data it read or wrote wasn't in it. The more misses, the darker.
- **last**, in some viewers, the misses in the last-level cache, the biggest one.

The counts are shortened: `4.19 M` is about 4.19 million, and `65.5 k`, about 65,500. The narration gives the exact numbers.

Below is the terminal. First comes what the program prints when it runs on its own, as always, with the program's own time measurements shown in yellow. They are real, from the computer the programs were recorded on, and yours will be different. Then comes Cachegrind's summary, which counts the whole program, C library included.

So that the counts come out the same on any computer, Cachegrind always simulates the same cache: an L1 data cache of 32 KiB, with lines of 64 bytes, and a last-level cache of 8 MiB. Many of today's processors have similar caches.

### 1 · Measuring and counting

:::{tip} Predict
`is_prime` tries to divide `n` by all the numbers from 2 to `n - 1`. Which line do you think takes the most time? Will the three measurements come out the same?
:::

```c
#include <stdio.h>
#include <time.h>

int is_prime(int n) {
    if (n < 2)
        return 0;
    for (int d = 2; d < n; d++)
        if (n % d == 0)
            return 0;
    return 1;
}

int count_primes(int limit) {
    int count = 0;
    for (int n = 0; n < limit; n++)
        count += is_prime(n);
    return count;
}

double now(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    for (int run = 1; run <= 3; run++) {
        double t0 = now();
        int c = count_primes(20000);
        double t1 = now();
        printf("%d primes below 20000\n", c);
        printf("~ run %d: %.2f ms\n", run, (t1 - t0) * 1e3);
    }
    return 0;
}
```

```{anywidget} ../widgets/rendimiento.mjs
{"archivo":"datos/rendimiento/25-rendimiento-1.json","config":{"etiqueta":"measuring","idea":"The three clock measurements don't agree; Cachegrind's counts always do. And they say where the time goes: nearly all of it, on two lines.","titulo":"Counting primes","lineas":[7,8],"ejecuciones":[{"nombre":"As usual"}],"notas":{"1":"The two lines above are the loop in <code>is_prime</code>: the comparison <code>d &lt; n</code> and the division in <code>n % d</code>, about 64 million times each, adding up the three counts. There are no cache misses: the program only uses a few variables, which fit with room to spare."}}}
```

The program counts the primes below 20,000 three times in a row, and measures each one. All three give 2262, but the times don't quite agree: the computer is doing other things at the same time, and the processor may change speed. That is why a single measurement isn't enough. You repeat it, and look at how much it varies.

Cachegrind doesn't measure time: it counts. Line 8, the division, accounts for 60% of the program's instructions, and line 7, the loop, for nearly all the rest. That is what a **profiler** does: it says where the work goes. Measuring says how long it takes; counting says where. To go faster, you have to change those two lines, and not the others (exercise 1).

### 2 · The cache: by rows or by columns

:::{tip} Predict
`by_rows` and `by_columns` add up the same 1,048,576 numbers, with the same instructions. Will they take the same time?
:::

```c
#include <stdio.h>
#include <time.h>

#define N 1024

static int m[N][N];

long by_rows(void) {
    long s = 0;
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++)
            s += m[i][j];
    return s;
}

long by_columns(void) {
    long s = 0;
    for (int j = 0; j < N; j++)
        for (int i = 0; i < N; i++)
            s += m[i][j];
    return s;
}

double now(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    for (int i = 0; i < N; i++)
        for (int j = 0; j < N; j++)
            m[i][j] = 1;
    double t0 = now();
    long a = by_rows();
    double t1 = now();
    long b = by_columns();
    double t2 = now();
    printf("by rows: %ld\nby columns: %ld\n", a, b);
    printf("~ by_rows: %.2f ms\n", (t1 - t0) * 1e3);
    printf("~ by_columns: %.2f ms\n", (t2 - t1) * 1e3);
    return 0;
}
```

```{anywidget} ../widgets/rendimiento.mjs
{"archivo":"datos/rendimiento/25-rendimiento-2.json","config":{"etiqueta":"cache","idea":"The same instructions, and sixteen times as many misses. By columns, each number is 4 KiB further on than the previous one, in another cache line.","titulo":"Rows and columns","lineas":[12,20],"ejecuciones":[{"nombre":"As usual"}],"notas":{"1":"By rows, a miss brings a line of 64 bytes with 16 <code>int</code>: one is read from memory and the next 15 are already there. By columns, when the loop comes back to a row, the line it brought is no longer there: only 512 lines fit in the L1, and the loop has gone through 1024 rows."}}}
```

A matrix `int m[N][N]` is an array of `N` rows, and each row is an array of `N` `int`. Like any array (chapter 7), everything is side by side in memory, one row after another: `m[0][0]`, `m[0][1]`, …, `m[0][1023]`, and then `m[1][0]`. Each row is 4096 bytes.

`by_rows` reads the numbers in that order. The first one misses, and the cache brings a whole line, 64 bytes: that number and the next 15, which no longer miss. That makes 65,536 misses in 1,048,576 reads, one in every 16.

`by_columns` reads `m[0][0]`, `m[1][0]`, `m[2][0]`…, each one 4096 bytes further on than the previous one, in another line. When it comes back to row 0 for `m[0][1]`, 1023 more lines have gone by, and the one it brought is no longer there: the L1 is 32 KiB, 512 lines. It misses all 1,048,576 times.

The instructions are the same in both functions. The time isn't: by columns takes longer, although not sixteen times as long, because the real processor helps (section 7).

### 3 · What fits and what doesn't

:::{tip} Predict
`hop` makes 4,194,304 reads, hopping through an array 1031 at a time. Will it take the same time with an array of 16 KiB as with one of 64 MiB?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

#define READS 4194304

long hop(const int *v, int n) {
    long s = 0;
    int j = 0;
    for (int k = 0; k < READS; k++) {
        s += v[j];
        j = (j + 1031) & (n - 1);
    }
    return s;
}

double now(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    int *v = malloc(N * sizeof(int));
    if (v == NULL)
        return 1;
    for (int i = 0; i < N; i++)
        v[i] = 1;
    double t0 = now();
    long s = hop(v, N);
    double t1 = now();
    printf("%d int (%zu KiB): %ld reads\n", N, N * sizeof(int) / 1024, s);
    printf("~ hop: %.2f ms\n", (t1 - t0) * 1e3);
    free(v);
    return 0;
}
```

```{anywidget} ../widgets/rendimiento.mjs
{"archivo":"datos/rendimiento/25-rendimiento-3.json","config":{"etiqueta":"size","idea":"The same reads, with arrays of three sizes. If it fits in the L1, it never misses; if it doesn't fit, it always misses. And if it doesn't fit in the last-level cache either, it goes to memory every time.","titulo":"Hopping through an array","ultima":true,"lineas":[11],"ejecuciones":[{"nombre":"16 KiB","opciones":["-DN=4096"]},{"nombre":"4 MiB","opciones":["-DN=1048576"]},{"nombre":"64 MiB","opciones":["-DN=16777216"]}],"notas":{"1":"The whole array, 16 KiB, fits in the 32 KiB L1. The loop that fills it brought it to the cache, and it doesn't leave.","2":"4 MiB doesn't fit in the L1, but it does fit in the last-level cache, which is 8 MiB: each read misses in the L1 and hits in the last one.","3":"64 MiB doesn't fit in any cache: nearly all the reads miss in both and go to memory."}}}
```

`N` isn't in the program: it arrives when you compile, with `-DN=4096`, which defines the macro `N` as if there were a `#define` (chapter 17). Since `n` is a power of 2, `& (n - 1)` gives the same as the remainder of dividing by `n`, and it is faster: the mask keeps the low bits (chapter 18). The hop of 1031 `int`s takes each read to another cache line, far from the previous one.

With 16 KiB, the whole array fits in the L1, and line 11 never misses. With 4 MiB, it no longer fits: it misses on each read, 4,194,304 times, but the data is in the last-level cache, which is slower than the L1 and much faster than memory. With 64 MiB, it doesn't fit in the last one either: nearly all the reads go to memory. The time grows with each step, and with 64 MiB it is several times that of 16 KiB.

What matters isn't how much memory the program uses, but how much it uses **at the same time**. If what it goes through again and again fits in the cache, it goes fast.

### 4 · An array and a list

:::{tip} Predict
`sum_array` and `sum_list` add up 100,000 ones. In the list, the nodes are linked out of order. Which one will miss more?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

#define N 100000

struct node {
    int value;
    struct node *next;
};

long sum_array(const int *v) {
    long s = 0;
    for (int i = 0; i < N; i++)
        s += v[i];
    return s;
}

long sum_list(const struct node *p) {
    long s = 0;
    for (; p != NULL; p = p->next)
        s += p->value;
    return s;
}

double now(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    static int v[N];
    static struct node *nodes[N];
    for (int i = 0; i < N; i++) {
        v[i] = 1;
        nodes[i] = malloc(sizeof(struct node));
        nodes[i]->value = 1;
    }
    srand(1);
    for (int i = N - 1; i > 0; i--) {
        int j = rand() % (i + 1);
        struct node *t = nodes[i];
        nodes[i] = nodes[j];
        nodes[j] = t;
    }
    for (int i = 0; i < N - 1; i++)
        nodes[i]->next = nodes[i + 1];
    nodes[N - 1]->next = NULL;
    double t0 = now();
    long a = sum_array(v);
    double t1 = now();
    long b = sum_list(nodes[0]);
    double t2 = now();
    printf("array %ld, list %ld\n", a, b);
    printf("~ sum_array: %.3f ms\n", (t1 - t0) * 1e3);
    printf("~ sum_list: %.3f ms\n", (t2 - t1) * 1e3);
    for (int i = 0; i < N; i++)
        free(nodes[i]);
    return 0;
}
```

```{anywidget} ../widgets/rendimiento.mjs
{"archivo":"datos/rendimiento/25-rendimiento-4.json","config":{"etiqueta":"list","idea":"The array misses once every 16 numbers. The list, nearly once per node: each one is in a different place in memory.","titulo":"Following pointers","lineas":[15,22],"ejecuciones":[{"nombre":"As usual"}],"notas":{"1":"The other misses belong to <code>main</code>, which creates the nodes, shuffles them and links them. Besides, the list can't get ahead: until the node arrives, nobody knows where the next one is."}}}
```

The 100,000 `int`s of the array are side by side, and `sum_array` misses 6250 times, once every 16. The nodes of the list are allocated by `malloc` one by one (chapter 10), and `main` links them in a random order, which is how they end up after many insertions and deletions. `sum_list` jumps from one place to another in memory, and misses 99,507 times, nearly once per node.

The time says the same: the list takes many times as long as the array. That is why, if you can choose, an array usually goes faster than a list, even though putting an element in the middle costs more (chapter 11).

### 5 · What the optimizer does, and what it doesn't

:::{tip} Predict
With `-O2`, GCC turns `sum` into far fewer instructions (chapter 21). Are there fewer cache misses too?
:::

```c
#include <stdio.h>
#include <time.h>

#define N 1048576

static int v[N];

long sum(const int *a, int n) {
    long s = 0;
    for (int i = 0; i < n; i++)
        s += a[i];
    return s;
}

double now(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    for (int i = 0; i < N; i++)
        v[i] = 1;
    double t0 = now();
    long s = sum(v, N);
    double t1 = now();
    printf("sum %ld\n", s);
    printf("~ sum: %.3f ms\n", (t1 - t0) * 1e3);
    return 0;
}
```

```{anywidget} ../widgets/rendimiento.mjs
{"archivo":"datos/rendimiento/25-rendimiento-5.json","config":{"etiqueta":"-O2","idea":"With -O2, the instructions go down to less than a third. The cache misses are still exactly the same: the data is the same, and it is in the same place.","titulo":"Optimizing isn't enough","lineas":[11],"ejecuciones":[{"nombre":"-O0"},{"nombre":"-O2","opciones":["-O2"]}],"notas":{"2":"With <code>-O2</code>, GCC reads the <code>int</code> four at a time with vector instructions (chapter 21): that is why there are four times fewer accesses. But the cache lines that have to be brought are the same: 4 MiB divided by 64 bytes, 65,536."}}}
```

With `-O0`, line 11 runs 8,388,608 instructions; with `-O2`, 2,359,296, and it takes quite a bit less time. But it misses 65,536 times in both cases: the array is 4 MiB, and its 65,536 cache lines have to be brought once, however they are read.

The optimizer changes the instructions. Whoever writes the program decides where the data is: the matrix, the array or the list, the order of the loops, what goes inside each `struct`.

::::{div}
:class: afondo
### 6 · Only what is needed

:::{tip} Predict
Both functions take the average of 100,000 `x` coordinates. One reads them from an array of `struct point`; the other, from an array of `double`. Which one will miss more?
:::

```c
#include <stdio.h>
#include <time.h>

#define N 100000

struct point {
    double x, y, z, weight;
    char name[32];
};

static struct point points[N];
static double xs[N];

double average_x_structs(void) {
    double s = 0;
    for (int i = 0; i < N; i++)
        s += points[i].x;
    return s / N;
}

double average_x_array(void) {
    double s = 0;
    for (int i = 0; i < N; i++)
        s += xs[i];
    return s / N;
}

double now(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec / 1e9;
}

int main(void) {
    for (int i = 0; i < N; i++) {
        points[i].x = 2;
        xs[i] = 2;
    }
    double t0 = now();
    double a = average_x_structs();
    double t1 = now();
    double b = average_x_array();
    double t2 = now();
    printf("struct point: %zu bytes\naverages: %g %g\n", sizeof(struct point), a, b);
    printf("~ average_x_structs: %.3f ms\n", (t1 - t0) * 1e3);
    printf("~ average_x_array: %.3f ms\n", (t2 - t1) * 1e3);
    return 0;
}
```

```{anywidget} ../widgets/rendimiento.mjs
{"archivo":"datos/rendimiento/25-rendimiento-6.json","config":{"etiqueta":"struct","idea":"A struct point takes up 64 bytes, a whole cache line, and the average only uses 8. With the x values in an array of their own, each line brings 8 useful ones.","titulo":"Structs or arrays","lineas":[17,24],"ejecuciones":[{"nombre":"As usual"}],"notas":{"1":"Both functions run nearly the same instructions: the difference is in the cache lines they bring."}}}
```

Each `struct point` takes up 64 bytes (chapter 9), exactly one cache line. `average_x_structs` only uses the field `x`, 8 bytes, but each read brings a whole line: 100,000 misses, one per point, and 56 of every 64 bytes brought are no use.

`average_x_array` reads the same 100,000 `double`s from an array where they are side by side: each line brings 8, and it misses 12,500 times, eight times fewer.

Keeping each field in an array of its own is called a **struct of arrays**, as opposed to the usual **array of structs**. It isn't always better: if the program uses all the fields of each point, the array of structs has them together. It depends on which data is used at the same time.

### 7 · The real processor

Cachegrind simulates a simple cache. Its own manual warns that it is basic and that it probably doesn't behave like a modern processor. The most important thing it lacks is the **prefetcher**: the processor sees that the program reads consecutive positions, or positions always separated by the same distance, and brings the next lines before it is asked for them. But the prefetcher doesn't go from one page of memory to another, and a jump of 4 KiB leaves it with nothing to fetch ahead: that is why `hop`, in section 3, hops so far. By columns, section 2 jumps 4 KiB each time too. If it doesn't take sixteen times as long, it is because the real processor doesn't stand still at each miss: it goes on with other instructions and waits for several lines at once.

To count what happens in the real processor, Linux has `perf`, which reads its counters of misses, instructions and branches. Cachegrind can also simulate how the processor guesses the way each `if` will go, with `--branch-sim=yes` (exercise 8).

And one last rule, the most important one: measure before you change anything. Nearly always, the time is spent on a few lines, as in section 1, and they aren't the ones you expected.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Measuring a piece | `clock_gettime(CLOCK_MONOTONIC, &t)` before and after | `time.perf_counter()` before and after | `let t = Instant::now();` and then `t.elapsed()` |
| A table of numbers | `int m[N][N]`: all side by side | A list of lists: each list stores references, 8 bytes each, to objects that are somewhere else | `Vec<i32>`: side by side; `Vec<Vec<i32>>`: each row in a different place on the heap |

Checked with Python 3.13 and Rust 1.97. In Python, a list of 1000 elements takes up 8056 bytes, 8 per reference, and each integer is an object of at least 28 bytes. In Rust, a `Vec<i32>` is 24 bytes (address, length and capacity), and its numbers are on the heap.
:::

## Connections

- Chapter 7 showed that an array, and a matrix, are consecutive bytes. This chapter shows why that matters so much.
- Chapter 21 showed what the optimizer does. Section 5 shows what it can't do.
- Chapter 26 counts the words of a whole book: you will need a fast hash table, and you will have to measure it.

## What is still missing

You now know how to write C, debug it, watch it, test it and measure it, each thing separately and with small programs. What is left is to put it all together in a real program: read a whole book from a file, split it into words, count them in a hash table that grows by itself, sort them, free all the memory without leaks, and check that it goes fast. It is the first project, chapter 26: *Counting the words of a public-domain book*.

## Exercises

1. **Up to the square root.** In section 1, change `d < n` to `d * d <= n`: if `n` has a divisor, one of them is less than or equal to its square root. Do you still get 2262? How many instructions does line 8 run now?

2. **Filling by columns.** In the `main` of section 2, change `m[i][j] = 1;` to `m[j][i] = 1;`. How many misses does that line have now?

3. **With `long`.** Change `static int m[N][N];` to `static long m[N][N];` in section 2. How many misses do `by_rows` and `by_columns` have now?

4. **A list in order.** In section 4, remove the loop that shuffles the nodes (the one with `srand` and `rand`). How many misses does line 22 have now?

5. **Your cache line.** How many bytes does a cache line have on your computer? Ask it with `getconf LEVEL1_DCACHE_LINESIZE`.

6. **A smaller point.** In section 6, remove the field `name` from `struct point`. How many bytes does it take up now, and how many misses does line 17 have?

::::{div}
:class: afondo
7. **The optimizer changes the order.** Compile section 2 with `-O2` and with `-O3`. How many misses does `by_columns` have with each one? How long does it take?

8. **Guessing the way.** This program adds up the numbers in an array that are greater than or equal to 128. Run it with `valgrind --tool=cachegrind --branch-sim=yes`, with the array out of order and sorted with `qsort` (chapter 15). How many times does the simulated processor get the `if` wrong?

   ```c
   long s = 0;
   for (int i = 0; i < N; i++)
       if (v[i] >= 128)
           s += v[i];
   ```
::::

## Answers

1. Yes, 2262. Line 8 goes from 382,816,242 instructions to 5,422,950, seventy times fewer, and each count takes less than 1 ms instead of more than 40. When there is no divisor up to the square root, there won't be one after it: a prime number close to 20,000 stops trying at 141 instead of going on to nearly 20,000.
2. Line 33 now misses 1,048,576 times when writing, once for each `int`, instead of 65,536. Filling by columns has the same problem as adding up by columns: writing also brings the whole line to the cache.
3. A `long` takes up 8 bytes, and 8 fit in a line of 64: `by_rows` misses 131,072 times, twice as many as before. `by_columns` still misses on every read, 1,048,576 times.
4. 50,001 misses, half as many as before. `malloc` allocates the nodes one after another, in chunks of 32 bytes (chapter 20), and two fit in each cache line. And the list goes nearly as fast as the array.
5. 64 bytes on the computer used for the book, and on nearly all of today's computers.
6. It takes up 32 bytes, and two points fit in a line: line 17 misses 50,000 times, half as many as before, but still four times as many as the array of `double`.

::::{div}
:class: afondo
7. With `-O2`, `by_columns` misses 262,144 times: GCC reads four columns at the same time, 16 bytes with one vector instruction, and each line it brings is good for four numbers. With `-O3`, 65,536, as by rows, and it takes about the same time: GCC has swapped the two loops. It does so with `-floop-interchange`, which `-O3` turns on. It isn't wise to count on it: the optimizer only changes the order when it can prove that the result is the same.
8. Out of order, the processor guesses the `if` wrong about 50,000 times out of 100,000, half of them: the numbers are random, and there is no way to guess. Sorted, only a few times: first come all the ones less than 128 and then all the others, and the processor nearly always gets it right. The exact number may change a little from one computer to another: on the one used for the original Spanish edition there are 49,985 mistakes, and on the one that checks that edition on GitHub, 49,986. On a real processor, each mistake costs time: on the computer used for the book, with the array sorted, the loop takes quite a bit less, even though it does the same calculations.
::::
