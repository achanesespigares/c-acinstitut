---
title: Testing a C program
subtitle: Letting the computer check each case
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

The tools in chapter 23 only see what happens in the run they watch. The empty list in chapter 22 broke `last` only if somebody called `last` with an empty list. A mistake in a branch nobody goes through gives no sign, neither with ASan nor with Valgrind.

So far, each program in the book was tested by hand: you run it, look at what it prints and decide whether it is right. With a big program, or with every change, that is no longer possible.

## The question

How do you check, without judging by eye, that a function does what it should? Which cases do you have to test? How do you know which parts of the program nobody has tested? And what happens when you test with data that nobody has chosen?

## The idea

A **test** is a piece of program that calls a function with some data and checks that it returns what it should. A test program does many of them, one after another, counts the ones that fail and ends with an exit code that says so: 0 if everything went well, another number if not. That way another program can run it, without anyone looking.

Three tools help:

- **`assert`**, from `<assert.h>`, checks a condition inside the function itself, and if it isn't met, it stops the program;
- **gcov** counts how many times each line has run: what no test has run isn't tested;
- the **sanitizers** from chapter 23, together with the tests: the tests go through the cases, and ASan and UBSan watch each one.

## Building it

In this chapter, each program has its tests in `main`. To make them easy to write, they all start with the same thing, right below the function they test:

```c
static int failures = 0;

static void check(int ok, const char *what) {
    printf("%s %s\n", ok ? "ok    " : "FAIL  ", what);
    if (!ok)
        failures++;
}

#define CHECK(e) check((e), #e)
```

`CHECK(is_leap(2024) == 1)` calculates the expression and prints `ok` or `FAIL` followed by the expression exactly as you wrote it: the `#e` in the macro turns it into text (the preprocessor, chapter 17). At the end, `main` prints how many have failed and returns `failures != 0`: 0 if they all pass, 1 if not.

The viewers show the program with, to the left of each line, the number of times it has run, according to gcov. The lines that no test has run are shown in ochre with `#####`, the way gcov marks them; a `*` says that part of the line has never run; a `-`, that the line has no code. To count, GCC compiles the program with `--coverage`, which adds a counter to each piece, and the program saves the counters when it ends, in `program.gcda`. Below are the terminal with the tests, the ones that pass in green and the ones that fail in red, and gcov's summary. Some viewers compare two ways of compiling: choose them with the buttons.

### 1 · A test is a program

:::{tip} Predict
A year is a leap year if it is a multiple of 4, except the multiples of 100, which are only leap years if they are also multiples of 400. Which test will fail?
:::

```c
#include <stdio.h>

int is_leap(int y) {
    return y % 4 == 0;
}

static int failures = 0;

static void check(int ok, const char *what) {
    printf("%s %s\n", ok ? "ok    " : "FAIL  ", what);
    if (!ok)
        failures++;
}

#define CHECK(e) check((e), #e)

int main(void) {
    CHECK(is_leap(2024) == 1);
    CHECK(is_leap(2023) == 0);
    CHECK(is_leap(1900) == 0);
    CHECK(is_leap(2000) == 1);
    printf("%d failed\n", failures);
    return failures != 0;
}
```

```{anywidget} ../widgets/pruebas.mjs
{"archivo":"datos/pruebas/24-pruebas-1.json","config":{"etiqueta":"tests","idea":"Four tests, each one with a case and its answer. One fails: the computer has checked it by itself, and the exit code says so.","titulo":"Is 1900 a leap year?","ejecuciones":[{"nombre":"Tests"}],"notas":{"1":"Every line has run, and even so one test fails: just because a line runs doesn't mean it does what it should."}}}
```

`is_leap` only looks at whether the year is a multiple of 4, and 1900 is. The test `is_leap(1900) == 0` fails, and the program ends with code 1. Nobody has had to look at the output: the exit code already says that something is wrong.

The tests don't say where the mistake is, but they say which case it fails with, and that case is exactly what you need to look for it with gdb (chapter 22). And you only write them once: each time you change `is_leap`, you run them again in a second.

### 2 · What nobody has tested

:::{tip} Predict
This `is_leap` does take the 100s and the 400s into account. With these two tests, which lines never run?
:::

```c
#include <stdio.h>

int is_leap(int y) {
    if (y % 400 == 0)
        return 1;
    if (y % 100 == 0)
        return 0;
    return y % 4 == 0;
}

static int failures = 0;

static void check(int ok, const char *what) {
    printf("%s %s\n", ok ? "ok    " : "FAIL  ", what);
    if (!ok)
        failures++;
}

#define CHECK(e) check((e), #e)

int main(void) {
    CHECK(is_leap(2024) == 1);
    CHECK(is_leap(2023) == 0);
    printf("%d failed\n", failures);
    return failures != 0;
}
```

```{anywidget} ../widgets/pruebas.mjs
{"archivo":"datos/pruebas/24-pruebas-2.json","config":{"etiqueta":"gcov","idea":"Both tests pass, but gcov says that lines 5 and 7 have never run: nobody has tested the cases of the multiples of 400 and of 100.","titulo":"What gcov sees","ejecuciones":[{"nombre":"Tests"}],"notas":{"1":"Line 16 hasn't run either: <code>failures++</code> only runs if a test fails. And line 14 has a <code>*</code>: the <code>\"FAIL  \"</code> part of the <code>?:</code> has never been used."}}}
```

Both tests pass: `0 failed` and code 0. But gcov says that only 81.25% of the lines with code have run, and marks lines 5 and 7 with `#####`: the two `return`s for the multiples of 400 and of 100. Those lines could be wrong, and nobody would know. With 1900 and 2000, both of them run (exercise 1).

Coverage tells you what **isn't** tested. It doesn't work the other way around: in section 1, every line ran and one test failed. A line that runs isn't a correct line.

### 3 · `assert`: checking inside

:::{tip} Predict
`average` starts with `assert(n > 0)`. What happens with the third test? And if it is compiled with `-DNDEBUG`?
:::

```c
#include <assert.h>
#include <stdio.h>

int average(const int *v, int n) {
    assert(n > 0);
    int sum = 0;
    for (int i = 0; i < n; i++)
        sum = sum + v[i];
    return sum / n;
}

static int failures = 0;

static void check(int ok, const char *what) {
    printf("%s %s\n", ok ? "ok    " : "FAIL  ", what);
    if (!ok)
        failures++;
}

#define CHECK(e) check((e), #e)

int main(void) {
    int grades[4] = {6, 8, 9, 9};
    CHECK(average(grades, 4) == 8);
    CHECK(average(grades, 1) == 6);
    CHECK(average(grades, 0) == 0);
    printf("%d failed\n", failures);
    return failures != 0;
}
```

```{anywidget} ../widgets/pruebas.mjs
{"archivo":"datos/pruebas/24-pruebas-3.json","config":{"etiqueta":"assert","idea":"assert stops the program as soon as its condition isn't met, and says which condition, at which line and in which function. With -DNDEBUG it disappears, and the real error, dividing by 0, kills the program without a word.","titulo":"An average of zero grades","lineaSenal":9,"ejecuciones":[{"nombre":"As usual"},{"nombre":"With -DNDEBUG","opciones":["-DNDEBUG"]}],"notas":{"1":"<code>program: program.c:5: average: Assertion `n &gt; 0' failed.</code> is all you need to start looking: the program, the file, the line, the function and the condition.","2":"Without <code>assert</code>, <code>average</code> goes on with <code>n</code> being 0 and gets to <code>sum / n</code>, at line 9. Dividing an integer by 0 is undefined behavior (chapter 19); on x86-64, the processor stops it with <code>SIGFPE</code>."}}}
```

`assert(n > 0)` says what `average` needs in order to work: that there is at least one grade. If it isn't met, `assert` prints the condition, the file, the line and the function, and stops the program with `abort` (`SIGABRT`). The third test never gets to print `FAIL`: the program dies inside `average`.

With **`-DNDEBUG`** (defining the macro `NDEBUG` when you compile), every `assert` disappears: it checks nothing and costs nothing. Many programs are compiled this way before giving them to others. Then the third test gets to `sum / n` with `n` at 0, and the program dies with `SIGFPE`, without saying where. An `assert` doesn't fix anything; it only makes the error show up earlier and with a message. And since it can disappear, the condition must not change anything (exercise 3).

In both cases, the program dies before saving the counters, and gcov has nothing to count.

### 4 · The cases at the edges

:::{tip} Predict
`count_words` counts the spaces and adds 1. Which tests will fail?
:::

```c
#include <stdio.h>

int count_words(const char *s) {
    int n = 1;
    for (int i = 0; s[i] != '\0'; i++)
        if (s[i] == ' ')
            n++;
    return n;
}

static int failures = 0;

static void check(int ok, const char *what) {
    printf("%s %s\n", ok ? "ok    " : "FAIL  ", what);
    if (!ok)
        failures++;
}

#define CHECK(e) check((e), #e)

int main(void) {
    CHECK(count_words("hello") == 1);
    CHECK(count_words("hello world") == 2);
    CHECK(count_words("") == 0);
    CHECK(count_words("hello  world") == 2);
    CHECK(count_words(" hello ") == 1);
    printf("%d failed\n", failures);
    return failures != 0;
}
```

```{anywidget} ../widgets/pruebas.mjs
{"archivo":"datos/pruebas/24-pruebas-4.json","config":{"etiqueta":"edges","idea":"With normal sentences, fine. With the empty string, two spaces in a row or spaces at the ends, wrong. Mistakes live at the edges.","titulo":"Counting words","ejecuciones":[{"nombre":"Tests"}],"notas":{"1":"Full coverage, and three failures. Every line has run; what is missing is thinking about the odd cases."}}}
```

The first two tests pass: with normal sentences, counting spaces and adding 1 works. The other three fail: the empty string (it has no words, but you get 1), two spaces in a row (you get 3 words) and the spaces at the ends (you get 3). They are the **edge cases**: the empty one, the one with only one element, the ends, what is repeated, the biggest one that fits. That is where whoever writes the function nearly always goes wrong, because they are thinking of the normal case.

gcov says that 100% of the lines have run. It is no use: what is missing isn't lines, but cases. A way of counting that fixes it is in exercise 2.

### 5 · Tests and sanitizers together

:::{tip} Predict
`contains` goes up to `i <= n`. With no sanitizers, will any test fail? And with `-fsanitize=address,undefined`?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int contains(const int *v, int n, int x) {
    for (int i = 0; i <= n; i++)
        if (v[i] == x)
            return 1;
    return 0;
}

static int failures = 0;

static void check(int ok, const char *what) {
    printf("%s %s\n", ok ? "ok    " : "FAIL  ", what);
    if (!ok)
        failures++;
}

#define CHECK(e) check((e), #e)

int main(void) {
    int *v = malloc(3 * sizeof(int));
    if (v == NULL)
        return 1;
    v[0] = 10;
    v[1] = 20;
    v[2] = 30;
    CHECK(contains(v, 3, 20) == 1);
    CHECK(contains(v, 3, 99) == 0);
    free(v);
    printf("%d failed\n", failures);
    return failures != 0;
}
```

```{anywidget} ../widgets/pruebas.mjs
{"archivo":"datos/pruebas/24-pruebas-5.json","config":{"etiqueta":"sanitizers","idea":"With no sanitizers, both tests pass: reading v[3] goes unnoticed. With ASan, the second test stops the program at the extra read.","titulo":"A test that passes by luck","ejecuciones":[{"nombre":"No sanitizers"},{"nombre":"With sanitizers","opciones":["-fsanitize=address,undefined"]}],"notas":{"1":"<code>contains(v, 3, 99)</code> goes through the 3 boxes and one more, <code>v[3]</code>, which doesn't belong to the block. There wasn't a 99 there, and the test passes by luck.","2":"The first test passes without a problem: it finds the 20 in <code>v[1]</code> and doesn't get to <code>v[3]</code>. The second one looks for the 99 right to the end, and ASan stops it at <code>v[3]</code>: the 12-byte block was allocated at line 22."}}}
```

With no sanitizers, both tests pass, and the program says `0 failed`. But the second one reads `v[3]`, outside the block, and it only passes because there wasn't a 99 there. With `-fsanitize=address,undefined`, ASan stops it at line 6: `heap-buffer-overflow`, `READ of size 4`.

That is why it is a good idea to run the tests with the sanitizers on: the tests go through the cases, and the sanitizers watch every access in every case. A test that passes by luck becomes one that really fails.

::::{div}
:class: afondo
### 6 · Random tests

:::{tip} Predict
`midpoint` passes the two tests written by hand. With a thousand pairs of random numbers, how many times will you get a midpoint that isn't between the two?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int midpoint(int a, int b) {
    return (a + b) / 2;
}

static int failures = 0;

static void check(int ok, const char *what) {
    printf("%s %s\n", ok ? "ok    " : "FAIL  ", what);
    if (!ok)
        failures++;
}

#define CHECK(e) check((e), #e)

int main(void) {
    CHECK(midpoint(2, 8) == 5);
    CHECK(midpoint(-4, 4) == 0);
    srand(1);
    int bad = 0;
    for (int k = 0; k < 1000; k++) {
        int a = rand(), b = rand();
        int m = midpoint(a, b);
        int low = a < b ? a : b, high = a < b ? b : a;
        if (m < low || m > high)
            bad++;
    }
    CHECK(bad == 0);
    printf("%d of 1000 random ones wrong\n", bad);
    printf("%d failed\n", failures);
    return failures != 0;
}
```

```{anywidget} ../widgets/pruebas.mjs
{"archivo":"datos/pruebas/24-pruebas-6.json","config":{"etiqueta":"random","idea":"The tests written by hand use small numbers. With random numbers, a + b overflows half of the time. UBSan says why.","titulo":"A midpoint outside","ejecuciones":[{"nombre":"No sanitizers"},{"nombre":"With UBSan","opciones":["-fsanitize=undefined"]}],"notas":{"1":"<code>rand()</code> gives numbers from 0 to <code>RAND_MAX</code>, which with glibc is 2147483647, the biggest <code>int</code>. With two like that, <code>a + b</code> doesn't fit in an <code>int</code> half of the time.","2":"The first pair that <code>rand()</code> gives after <code>srand(1)</code>, 1804289383 and 846930886, already overflows."}}}
```

The tests written by hand use small numbers, like `midpoint(2, 8)`. **Random** tests don't choose the data: they generate a lot of it and check a property that must always hold. Here, that the midpoint is between the two numbers. With a thousand pairs, it fails for 501: `a + b` overflows and gives a negative number (chapter 19), so half of it is negative too. UBSan says why: `signed integer overflow`, at line 5.

With `srand(1)`, `rand()` always gives the same series, so the failure can be repeated and tracked down. The classic fix is `a + (b - a) / 2` (exercise 5).

### 7 · Testing in earnest

This chapter writes the tests by hand, with `CHECK`. In a real project you use a testing library, which does the same thing with more conveniences: it separates the tests into functions, says at which line each one failed and what the value of each side was. The idea is the one you have seen.

Random tests have an automatic version, *fuzzing*: a program that keeps generating inputs, using coverage to see which ones reach new lines, so as to keep those. Clang comes with it as `-fsanitize=fuzzer`; GCC doesn't have it (exercise 8). And coverage can also count the branches of each `if`, with `gcov -b`.

The important thing is that the tests always run, by themselves. This book does it: every time the original Spanish edition changes, GitHub compiles and runs all the programs again, with GCC and gdb, and checks that they give exactly the same as last time. If a change breaks something in an earlier chapter, it is seen before it is published. It is a **regression test**: it checks that what used to work still works. The interpreter in the [Lab](lab.md) is tested in another way: each program in the book is run by it and by GCC, and the two traces have to match step by step. Comparing with a program known to be correct is testing too.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Checking inside | `assert(n > 0)`; it disappears with `-DNDEBUG` | `assert n > 0`; it disappears with `python3 -O` | `assert!(n > 0)`, always; `debug_assert!(n > 0)` disappears with `rustc -O` |
| Writing tests | By hand, as here, or with a library | `unittest`, which comes with Python | `#[test]` above a function, and `cargo test` |
| When it fails | ``Assertion `n > 0' failed.`` and `SIGABRT` | `AssertionError` | `assertion failed: n > 0`, and a *panic* |

Checked with Python 3.13 and Rust 1.97. In Rust, `assert_eq!(a, b)` also prints the two values when they aren't equal.
:::

## Connections

- Chapter 17 showed the preprocessor. `#e` inside a macro turns it into text: that is how `CHECK` can print the test exactly as it is.
- Chapter 25 measures speed. The tests tell you whether a change made to go faster has broken something.

## What is still missing

Now the program does what it should, and the tests prove it every time. But doing what it should isn't doing it fast. Of two programs that give the same result, one may take twice as long as the other, for reasons you can't see in the code, such as the order in which they go through memory. How do you really measure how long a program takes, and why? That is chapter 25, *Performance: the cache and measuring*.

## Exercises

1. **Full coverage.** Add the tests `is_leap(1900) == 0` and `is_leap(2000) == 1` to section 2. What does gcov say now? Which lines still don't run?

2. **Counting properly.** Fix `count_words` in section 4: count a word each time you find a character that isn't a space right after a space or at the beginning. Do all five tests pass?

3. **An `assert` with effects.** What does this program print when compiled normally? And with `-DNDEBUG`?

   ```c
   int c = 0;
   assert(++c == 1);
   printf("c = %d\n", c);
   ```

4. **Fixed and watched.** Change `i <= n` to `i < n` in section 5 and run the tests again with `-fsanitize=address,undefined`. What do they say?

5. **A midpoint that doesn't overflow.** Change `midpoint` in section 6 to `return a + (b - a) / 2;`. How many of the thousand fail? Does UBSan say anything?

6. **The exit code.** Run `./program && echo "all good"` with the program in section 1 and with the one in section 2. What does each one print?

::::{div}
:class: afondo
7. **Testing the tests.** In the `is_leap` of section 2, with the four tests from exercise 1, change `y % 400` to `y % 200`. Does any test fail? Which test would you add to make it fail?

8. ***Fuzzing* with GCC.** Compile any program with `gcc -fsanitize=fuzzer`. What does GCC say? And what does `gcov -b` say about the program in section 2?
::::

## Answers

1. `Lines executed:94.44% of 18` (the two new tests are two more lines). Lines 5 and 7 run now. Only line 16 is left, `failures++`, and the `"FAIL  "` part of line 14: they don't run because no test fails, and that is fine.
2. Yes, all five, with `0 failed`:

   ```c
   int count_words(const char *s) {
       int n = 0;
       for (int i = 0; s[i] != '\0'; i++)
           if (s[i] != ' ' && (i == 0 || s[i - 1] == ' '))
               n++;
       return n;
   }
   ```

   It no longer counts spaces, but beginnings of words. With the empty string it doesn't go into the loop and returns 0.
3. Normally, `c = 1`. With `-DNDEBUG`, `c = 0`: the whole `assert` disappears, `++c` included. What goes inside an `assert` must not change anything the program needs.
4. Both tests pass, `0 failed`, and neither ASan nor UBSan says anything.
5. None: `0 of 1000 random ones wrong`, and UBSan says nothing. With `a` and `b` between 0 and `RAND_MAX`, `b - a` always fits in an `int`, and so does `a` plus half the distance. With negative numbers, `b - a` could overflow again.
6. The one in section 1 doesn't print `all good`: it ends with code 1, and `&&` only runs what is on the right if what is on the left ends with 0. The one in section 2 does. That is how programs that run tests automatically chain them, as GitHub does with this book.

::::{div}
:class: afondo
7. None fails: 2000 is a multiple of 200 and of 400, and 1900 isn't a multiple of either of them. The tests don't tell the good function from the bad one. With `is_leap(2200) == 0`, they do: 2200 is a multiple of 200 but not of 400, and the changed version says that it is a leap year. Changing a function on purpose to see whether the tests notice is called **mutation testing**.
8. `unrecognized argument to '-fsanitize=' option: 'fuzzer'`: GCC doesn't have it. And `gcov -b`, with the two tests in section 2, adds `Branches executed:100.00% of 8` and `Taken at least once:50.00% of 8`: every condition has been evaluated, but half of the possible ways out have never been taken.
::::
