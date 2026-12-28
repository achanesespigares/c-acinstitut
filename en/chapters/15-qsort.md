---
title: "Function pointers: qsort and bsearch"
subtitle: Passing a way to compare
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

In a race, the runners are ranked by time. On an exam, by grade. In the phone book, by last name. The way of sorting is always the same, putting each thing in its place; what changes is the question you ask when you compare two of them: who got there first? who scored higher? who comes first in the alphabet?

## The question

Chapter 14 counted the words in a text and printed them in the order of their buckets: `sea`, `sun`, `the`, `and`, `sky`. To print them from the most repeated to the least, you have to sort the `struct` by their `count` field. The C library comes with a function that sorts any array, `qsort`. How does `qsort` know what “less” means in an array it knows nothing about?

## The idea

You tell it, by passing it a function. In C, a function is in memory too, in the area for the code, and it has an address. A **function pointer** stores that address, and with it you can call the function, or pass it to another function.

```c
int (*f)(int) = twice;   // f points to a function that takes an int and returns an int
int r = f(5);            // calls twice(5)
```

The parentheses in `(*f)` are needed: `int *f(int)` would declare a function that returns an `int *`.

`qsort` takes a **comparator**: a function that looks at two elements and returns a negative number if the first one goes before, a positive one if it goes after, and 0 if it makes no difference. Every time `qsort` needs to know which of two goes first, it calls the comparator.

## Building it

### 1 · A function has an address too

:::{tip} Predict
`f` points first to `twice` and then to `triple`. What do the three lines print?
:::

```c
#include <stdio.h>

int twice(int x) {
    return 2 * x;
}

int triple(int x) {
    return 3 * x;
}

int main(void) {
    int (*f)(int) = twice;
    printf("%d\n", f(5));
    f = triple;
    printf("%d\n", f(5));
    printf("%d\n", f == triple);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/15-qsort-1.json","config":{"etiqueta":"function pointer","idea":"A function pointer stores the address where a function's code starts. Calling through it means calling that function.","titulo":"The same call, two functions"}}
```

It prints `10`, `15` and `1`. Line 13 says `f(5)` and calls `twice`; line 15 says exactly the same and calls `triple`, because `f` has changed on line 14. In the viewer, `f` stores an address such as `0x555555555149`, in a read-only area: it is the program's code, not its data. Next to it is the name of the function it points to.

The name of a function, without parentheses, is its address, just as the name of an array is the address of its first element (chapter 7). That is why `f = triple` has no `&`, and that is why `f == triple` is 1: it compares two addresses.

### 2 · `qsort` and its comparator

`qsort` is in `<stdlib.h>` and takes four things: the array, how many elements it has, how big each one is and the comparator. It doesn't know what type the elements are: to `qsort`, the array is bytes, and each element is a piece of `sizeof(int)` bytes. That is why the comparator takes two `const void *`, pointers to “something”, and it is the comparator that converts them to what they really are.

:::{tip} Predict
`v` starts as `{40, 10, 30, 20}`. How many times do you think `qsort` calls `compare`?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int compare(const void *a, const void *b) {
    int x = *(const int *) a;
    int y = *(const int *) b;
    if (x < y)
        return -1;
    if (x > y)
        return 1;
    return 0;
}

int main(void) {
    int v[] = {40, 10, 30, 20};
    qsort(v, 4, sizeof(int), compare);
    for (int i = 0; i < 4; i++)
        printf("%d ", v[i]);
    printf("\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/15-qsort-2.json","config":{"etiqueta":"qsort","idea":"qsort can't compare your data. Every time it needs to know which one goes first, it calls the function you have given it.","titulo":"Five questions to sort four numbers"}}
```

It prints `10 20 30 40`. On line 16, `main` gives `qsort` the name `compare`, without parentheses: it doesn't call it, it passes its address. The one that calls it is `qsort`, from inside the C library.

In the viewer, each call appears on top of the frame of `main`, with `a` and `b` pointing to two boxes of `v`. Between the two frames there are others, those of `qsort`, which you can't see: they are library code, with no information for the debugger. On this computer, `qsort` asks 5 times: it compares 40 with 10 and 30 with 20, and then it merges the two pairs, which are already sorted: 10 with 20, 40 with 20 and 40 with 30. During the first questions, the values in `v` change places.

Lines 5 and 6 convert `a` to a `const int *` and read the `int` it points to. If `v` were made of `double`, the comparator would be another one, but `qsort` would be the same.

### 3 · Sorting by a field

:::{tip} Predict
The words from chapter 14 are sorted with `by_count`: first the ones that appear most and, if they appear the same number of times, in alphabetical order. What does the program print?
:::

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct word {
    const char *text;
    int count;
};

int by_count(const void *a, const void *b) {
    const struct word *p = a;
    const struct word *q = b;
    if (p->count > q->count)
        return -1;
    if (p->count < q->count)
        return 1;
    return strcmp(p->text, q->text);
}

int main(void) {
    struct word list[] = {{"sky", 1}, {"sea", 1}, {"the", 3}, {"sun", 1}, {"and", 2}};
    qsort(list, 5, sizeof(struct word), by_count);
    for (int i = 0; i < 5; i++)
        printf("%s %d\n", list[i].text, list[i].count);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/15-qsort-3.json","config":{"etiqueta":"by a field","idea":"The comparator decides what “before” means. To sort structs, it looks at the field that matters and, if they tie, breaks the tie with another one.","titulo":"From the most repeated to the least"}}
```

It prints `the 3`, `and 2`, `sea 1`, `sky 1` and `sun 1`. `by_count` looks at the `count` field first: if the first one has more, it returns −1, which means “this one goes before”. It is the opposite order from that of the numbers, because we want the biggest ones first. If they tie, the tie is broken by `strcmp`, which already returns negative, zero or positive, as `qsort` asks.

Lines 11 and 12 don't need an explicit conversion: in C, a `const void *` can be assigned to any other pointer to `const` data. And here `qsort` moves whole `struct` of 16 bytes: each element has its pointer to the text and its number, and the two travel together.

The tiebreak isn't there for decoration. The C standard doesn't say in what order the elements that the comparator considers equal end up: if `by_count` returned 0 for “sea”, “sky” and “sun”, they could come out in any order, and with another library, in a different one.

### 4 · Searching a sorted array

A sorted array lets you search as in the tree in chapter 13: look at the one in the middle and rule out half. It is **binary search**, and the library has it ready-made: `bsearch`. It takes the key you are looking for, the array, how many elements it has, how big each one is and the same kind of comparator. It returns a pointer to the element it finds, or `NULL`.

:::{tip} Predict
`v` has 7 elements, from 10 to 70. How many does `bsearch` look at to find the 60? And to know that the 65 isn't there?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int compare(const void *a, const void *b) {
    int x = *(const int *) a;
    int y = *(const int *) b;
    if (x < y)
        return -1;
    if (x > y)
        return 1;
    return 0;
}

int main(void) {
    int v[] = {10, 20, 30, 40, 50, 60, 70};
    int key = 60;
    int *p = bsearch(&key, v, 7, sizeof(int), compare);
    if (p != NULL)
        printf("60 is at v[%td]\n", p - v);
    key = 65;
    p = bsearch(&key, v, 7, sizeof(int), compare);
    printf("65: %s\n", p != NULL ? "found" : "not found");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/15-qsort-4.json","config":{"etiqueta":"bsearch","idea":"bsearch looks at the element in the middle and rules out the half where the key can't be. It needs the array to be sorted.","titulo":"Seven numbers, two or three questions"}}
```

For the 60, `bsearch` calls `compare` with the key and `v[3]`, the 40: the key is greater, so it rules out the left half. Then, with `v[5]`: the 60, found in 2 comparisons. Line 19 prints `60 is at v[5]`: subtracting two pointers to the same array gives how many elements there are between them (chapter 7), and `%td` is the format for that difference.

For the 65 it looks at the 40, the 60 and the 70, and then there is nothing left in between: `bsearch` returns `NULL` and line 22 prints `65: not found`. With `bsearch`, the first argument of the comparator is always the key, and the second is an element of the array: in the viewer, `a` points to `key` and `b` points to a box of `v`.

`bsearch` doesn't check that the array is sorted. If it isn't, the result means nothing (exercise 6).

### 5 · A comparator that subtracts

There is a shortcut that you see a lot: instead of the two `if`s, return the difference. If `x` is less than `y`, `x - y` is negative; if it is greater, positive. It looks like the same thing, only shorter.

:::{tip} Predict
`v` is `{2000000000, -2000000000, 0}`. What does line 11 print?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int compare(const void *a, const void *b) {
    return *(const int *) a - *(const int *) b;
}

int main(void) {
    int v[] = {2000000000, -2000000000, 0};
    qsort(v, 3, sizeof(int), compare);
    printf("%d %d %d\n", v[0], v[1], v[2]);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/15-qsort-5.json","config":{"etiqueta":"subtraction","idea":"x − y may not fit in an int. If it overflows, the sign comes out wrong, and qsort sorts according to a wrong answer.","titulo":"A difference that doesn't fit"}}
```

It prints `2000000000 -2000000000 0`, not sorted, and without any warning. The first question, −2,000,000,000 − 0, goes well. The second one is 2,000,000,000 − (−2,000,000,000), which should give 4,000,000,000, but the biggest `int` is 2,147,483,647: it doesn't fit. On this computer the calculation wraps around and `compare` returns −294,967,296, negative, as if 2,000,000,000 were smaller. `qsort` believes it.

In C, a calculation with signed integers that overflows is **undefined behavior**: the standard doesn't say what happens, and the compiler can assume that it never does. With `-fsanitize=undefined`, the program warns you when it runs: `signed integer overflow: 2000000000 - -2000000000 cannot be represented in type 'int'`. The safe way is the two `if`s, or their short version, `(x > y) - (x < y)`, which only compares and never overflows.

::::{div}
:class: afondo
### 6 · A table of functions

A function pointer can be a field of a `struct`, or an element of an array. That way, a table can match each symbol with the function that calculates it.

:::{tip} Predict
`ops` has three operations. What do lines 29 and 30 print?
:::

```c
#include <stdio.h>

int add(int a, int b) {
    return a + b;
}

int subtract(int a, int b) {
    return a - b;
}

int multiply(int a, int b) {
    return a * b;
}

struct operation {
    char symbol;
    int (*run)(int, int);
};

int calculate(const struct operation ops[], int n, char symbol, int a, int b) {
    for (int i = 0; i < n; i++)
        if (ops[i].symbol == symbol)
            return ops[i].run(a, b);
    return 0;
}

int main(void) {
    const struct operation ops[] = {{'+', add}, {'-', subtract}, {'*', multiply}};
    printf("%d\n", calculate(ops, 3, '*', 6, 7));
    printf("%d\n", calculate(ops, 3, '-', 6, 7));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/15-qsort-6.json","config":{"etiqueta":"table of functions","idea":"Each row of the table stores a symbol and the address of the function that calculates it. Choosing the operation means finding the row; doing it means calling through its pointer.","titulo":"One symbol, one function"}}
```

It prints `42` and `-1`. `calculate` goes through the table until it finds the row with the symbol, and on line 23 it calls that row's function with `ops[i].run(a, b)`. Each row of `ops` takes up 16 bytes: the `char`, 7 of padding and the pointer. In the viewer, each pointer says which function it points to.

Adding an operation means adding a row, without touching `calculate`. Language interpreters do something similar to decide what to do with each instruction. When the type is repeated a lot, a `typedef` makes it readable: with `typedef int (*operation)(int, int);`, the field is declared as `operation run;`.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Passing a function | A function pointer | The function itself: it is an object like any other | A function or a closure (`\|a, b\| …`) |
| Sorting | `qsort` with a comparator that takes `const void *` | `sorted(my_list, key=…)`: a function that gives the key of each element | `v.sort_by(\|a, b\| …)`, with a closure that returns an `Ordering` |
| Ties | In any order | The previous order is kept (stable) | `sort_by` is stable; `sort_unstable_by` isn't |
| Searching a sorted array | `bsearch`: a pointer or `NULL` | `bisect` | `binary_search`: `Ok(i)` if it is there, `Err(i)` with where it would go |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. In Python, `sorted(words, key=lambda p: (-p[1], p[0]))` gives the same order as section 3, without writing any comparator: the key of each word is the pair (−count, text). In Rust, looking for the 65 in the array in section 4 gives `Err(6)`: it isn't there, and it would go at position 6. Neither of them has to convert a `void *`: they know the type of what they are sorting.
:::

## Connections

- The `ORDER BY count DESC, text` in the [SQL book](https://sql.antonychanes.com/en/chapters/sorting) is the comparator `by_count` written as a list of columns.
- The project in chapter 26 ends this way: counting the words of a book with the hash table from chapter 14, moving them to an array and sorting them with `qsort`.

## What is still missing

All the programs so far have their data inside the code. The words in chapter 14 were an array of literals; a real book is in a file, and you should be able to save what the program counts in another one for next time. How do you read and write a file in C, and what is there between the program and the disk? That is chapter 16: files.

## Exercises

1. **Reading the declaration.** What does `int *f(int);` declare? And `int (*f)(int);`? Which of the two can take `f = twice`?

2. **Applying to everything.** Write `void apply(int v[], int n, int (*f)(int))`, which replaces each element with `f` of it. Try it with `twice` on `{1, 2, 3}`.

3. **From greatest to least.** Change `compare` in section 2 so that `qsort` sorts from greatest to least. Write it in the short form too.

4. **Sorting words.** Sort `const char *words[] = {"sun", "sea", "the", "sky", "and"}` alphabetically with `qsort`. What does the comparator get: a `char *` or something else?

5. **How many questions.** How many comparisons, at most, does a binary search make in a sorted array of 1000 elements?

6. **Not sorted.** Look for the 40 with `bsearch` in `{40, 10, 30, 20}`, without sorting it first. What does it return? Why?

::::{div}
:class: afondo
7. **One more for the calculator.** Add integer division to the table in section 6, with the symbol `/`. What do you have to change in `calculate`? What happens with `calculate(ops, 4, '/', 7, 0)`?

8. **Searching by text.** With `struct word list[]` sorted alphabetically, write a comparator for `bsearch` whose key is a `const char *`, not a `struct word`, and look for “sea”.
::::

## Answers

1. `int *f(int);` declares a function that takes an `int` and returns an `int *`: it isn't a variable, you can't assign anything to it, and GCC rejects `int *f(int) = twice;` with `function 'f' is initialized like a variable`. `int (*f)(int);` declares a function pointer, and it is the one that accepts `f = twice`.
2. `void apply(int v[], int n, int (*f)(int)) { for (int i = 0; i < n; i++) v[i] = f(v[i]); }`. With `twice`, `{1, 2, 3}` ends up as `{2, 4, 6}`.
3. Changing the two `return`s is enough: `if (x < y) return 1; if (x > y) return -1; return 0;`. In short, `return (x < y) - (x > y);`. You get `40 30 20 10`.
4. Each element of the array is a `const char *`, so the comparator gets pointers to them: `const char *const *`. `int alphabetical(const void *a, const void *b) { return strcmp(*(const char *const *) a, *(const char *const *) b); }`, with `qsort(words, 5, sizeof(words[0]), alphabetical)`. You get `and sea sky sun the`. Passing `strcmp` directly would compare the addresses as if they were text.
5. 10: each question leaves half, and 2¹⁰ = 1024 is the first power of 2 greater than 1000. If you count the calls to the comparator while looking for each of the 1000 elements and one that isn't there, no search goes over 10.
6. `NULL`, even though the 40 is there. `bsearch` looks first at the one in the middle, the 30: since 40 is greater, it rules out the left half, which is where the 40 is. Then it looks at the 20, which isn't it either, and that is the end. With the array unsorted, the standard says that the behavior is undefined: here you get `NULL`, but you can't count on anything.

::::{div}
:class: afondo
7. A function `int divide(int a, int b) { return a / b; }` and one more row, `{'/', divide}`: `calculate` doesn't change, only its `n`. `calculate(ops, 4, '/', 7, 2)` gives 3. With 0, the integer division by zero ends the program with `SIGFPE`, as in chapter 4: it is a good idea for `divide` to check it beforehand.
8. `int by_text(const void *key, const void *element) { return strcmp((const char *) key, ((const struct word *) element)->text); }`, with `bsearch("sea", list, 5, sizeof(struct word), by_text)`. It works because `bsearch` always passes the key as the first argument: the two arguments can have different types. The complete solution is in [`checks/15-qsort-h.c`](https://github.com/achanesespigares/c-acinstitut/blob/main/en/checks/15-qsort-h.c).
::::
