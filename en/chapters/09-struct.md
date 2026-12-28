---
title: struct, union and how they are laid out
subtitle: Different data in a single variable
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

In a high school office, every student has a card. At the top, the name; below it, the age; at the end, the average grade. They are different kinds of data, some text and two numbers, but they go together: they are filed, lent and copied as a single thing.

And all the cards are the same. The box for the grade is always at the same height, so whoever is looking for grades doesn't read the names: they go straight to that spot on each card.

## The question

An array puts a lot of data together, but all of it of the same type. How do you store a name, an age and a grade in a single variable? And where does each one end up inside that variable?

## The idea

A **`struct`** is a made-to-measure type: a list of **fields**, each one with its name and its type.

```c
struct student {
    char name[12];
    int age;
    double grade;
};
```

This doesn't create any variable: it describes the card. `struct student a;` creates one, and `a.grade` is its `grade` field. The dot is the operator that goes into the card.

In memory, the fields go in the order in which they are written, one after another. Each one starts at a fixed distance from the beginning, its **offset**, which is the same in every card of the same type. Like the box for the grade on the paper card.

## Building it

### 1 · A card with three boxes

:::{tip} Predict
`name` takes up 12 bytes, `age` 4 and `grade` 8. How big is the whole of `a`?
:::

```c
#include <stdio.h>

struct student {
    char name[12];
    int age;
    double grade;
};

int main(void) {
    struct student a = {"Ana", 17, 8.5};
    a.grade = 9.25;
    printf("%s, age %d: %.2f\n", a.name, a.age, a.grade);
    printf("%zu bytes\n", sizeof(a));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/09-struct-1.json","config":{"etiqueta":"struct","idea":"A struct puts fields of different types together in a single variable. Each field is at a fixed distance from the beginning: its offset.","titulo":"A card in memory"}}
```

Look at `a` in the viewer. Below its name are its fields, each one with its offset: `name` at `+0`, `age` at `+12` and `grade` at `+16`. Each field starts where the previous one ends, and the card takes up 24 bytes, the sum of all three.

Line 10 gives a value to the three fields at once, in order, between braces. The bytes of `name` left over after `Ana` and its zero stay at 0, as in chapter 8.

Line 11 changes just one field. In the viewer, `a.grade` lights up and the other two don't move.

### 2 · Passing a card to a function

You can pass a card to a function like any other value. The question is what the function gets: the card or a copy.

:::{tip} Predict
Both functions raise the grade by one point. What do lines 20 and 22 print?
:::

```c
#include <stdio.h>

struct student {
    char name[12];
    int age;
    double grade;
};

void raise_copy(struct student a) {
    a.grade = a.grade + 1;
}

void raise_grade(struct student *p) {
    p->grade = p->grade + 1;
}

int main(void) {
    struct student ana = {"Ana", 17, 8.5};
    raise_copy(ana);
    printf("%.2f\n", ana.grade);
    raise_grade(&ana);
    printf("%.2f\n", ana.grade);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/09-struct-2.json","config":{"etiqueta":"copy or pointer","idea":"A struct is passed to a function like any other value: copied whole. To change the original, the function needs its address, and it reaches the fields with the arrow ->.","titulo":"The card or its copy"}}
```

`raise_copy` gets a card of its own: C copies the 24 bytes of `ana` into `a`, inside the function's frame. Line 10 raises the grade of that copy, 9.5, and when the function returns the copy disappears with its frame. Line 20 prints `8.50`.

`raise_grade` gets the address of `ana`. Its arrow points to `ana`, in the frame of `main`. To reach a field through a pointer you write `p->grade`, which is a short form of `(*p).grade`: go to the card that `p` points to and get its `grade`. Now it is the grade of `ana` that changes, and line 22 prints `9.50`.

With big cards, the address has another advantage: it copies 8 bytes, however big the card is. That is why almost every function that works with a `struct` takes a pointer. If the function is only going to read the card, `const struct student *p` promises that, like the `const char *` in chapter 8.

### 3 · Gaps between the fields

On Ana's card, the sizes added up to exactly the size of the card. It isn't always like that.

:::{tip} Predict
Both types have the same three fields: two `char`s and a `double`, 10 bytes in total. What does line 18 print?
:::

```c
#include <stdio.h>

struct untidy {
    char initial;
    double grade;
    char group;
};

struct tidy {
    double grade;
    char initial;
    char group;
};

int main(void) {
    struct untidy d = {'A', 8.5, 'B'};
    struct tidy o = {8.5, 'A', 'B'};
    printf("%zu %zu\n", sizeof(d), sizeof(o));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/09-struct-3.json","config":{"etiqueta":"padding","idea":"Each field starts at an address that is a multiple of what its type asks for. If it doesn't fall there, the compiler leaves padding bytes, which belong to nobody.","titulo":"The same fields, another size"}}
```

It prints `24 16`. Neither of them takes up 10.

The reason is **alignment**. On x86-64, the rules shared by the compiler and the system, the **ABI**, ask each type to start at an address that is a multiple of its size: an `int` at a multiple of 4, a `double` at a multiple of 8. A `char` can go anywhere. That way a `double` is never split between two pieces of memory that the processor reads separately, and there are processors that can't even read a badly placed value.

Look at `d` in the viewer. `initial` is at `+0`. `grade` can't go at `+1`, which isn't a multiple of 8: it goes at `+8`, and the compiler leaves 7 bytes of **padding** in between. After `group`, at `+16`, there are 7 more. Those 14 bytes don't belong to any field: whatever is in them is left over, and the program doesn't use it.

Why the padding at the end? Because in an array of cards, the second one starts right where the first one ends, and its `grade` has to land on a multiple of 8 too. That is why the size of a `struct` is always a multiple of the alignment of its most demanding field: 24, not 17.

In `o`, the `grade` goes first, at `+0`, and the two `char`s fit side by side right after it, at `+8` and `+9`. Only the 6 bytes of padding at the end are left: 16 in total. The practical rule is to write the fields from biggest to smallest. In an array of a million cards, that is 8 million fewer bytes.

### 4 · A short name and a row of cards

Writing `struct student` every time gets tedious. **`typedef`** gives a type another name:

```c
typedef struct {
    char name[8];
    double grade;
} Student;
```

Now `Student` is a type, like `int`. And an array of `Student` is a row of cards, 16 bytes each, one after another.

:::{tip} Predict
Which card does `best` point to when the loop ends?
:::

```c
#include <stdio.h>

typedef struct {
    char name[8];
    double grade;
} Student;

int main(void) {
    Student students[3] = {{"Ana", 8.5}, {"Biel", 6.75}, {"Carla", 9.25}};
    const Student *best = &students[0];
    for (int i = 1; i < 3; i++)
        if (students[i].grade > best->grade)
            best = &students[i];
    printf("%s: %.2f\n", best->name, best->grade);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/09-struct-4.json","config":{"etiqueta":"typedef","idea":"An array of structs is a row of identical cards, side by side in memory. A pointer can point to one of them and move to another.","titulo":"Looking for the best grade"}}
```

`students` takes up 48 bytes: three cards of 16, in `students[0]`, `students[1]` and `students[2]`. `students[i].grade` is the grade on card `i`: first the index, then the field.

`best` doesn't copy any card: it stores the address of one. It starts at `students[0]`. On the first pass, 6.75 doesn't beat 8.5, and the arrow doesn't move; on the second one, 9.25 does, and line 13 takes it to `students[2]`. Line 14 prints `Carla: 9.25`.

### 5 · Two equal cards

You can copy a whole card with `=`. Can you compare them with `==`?

:::{tip} Predict
`a` and `b` have the same fields with the same values. Does it print `equal`?
:::

```c
#include <stdio.h>

struct point {
    int x;
    int y;
};

int main(void) {
    struct point a = {1, 2};
    struct point b = {1, 2};
    if (a == b)
        printf("equal\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/09-struct-5.json","config":{"etiqueta":"==","idea":"C copies a whole struct, but it can't compare one: you have to compare field by field.","titulo":"No comparison"}}
```

It never gets to run. GCC stops at line 11: `invalid operands to binary ==`, the operands of `==` are no good, because they are two `struct point`s. C doesn't compare cards.

You have to tell it what “equal” means, field by field: `a.x == b.x && a.y == b.y`. With many fields, you write a function that does it.

Comparing the bytes of the two cards, with `memcmp`, looks like a shortcut. It isn't: two cards with the same fields can have different leftovers in the padding. Exercise 8 checks it.

::::{div}
:class: afondo
### 6 · The same bytes, two readings

In a `struct`, each field has its own place. In a **`union`**, all the fields start at `+0`: they share the same bytes, and the union is as big as its biggest field (plus padding, if alignment asks for it). It is useful for storing one thing or another, never both at once. And it is useful for something more curious: writing a value as one type and reading its bytes as another.

:::{tip} Predict
`n.f` and `n.u` are the same 4 bytes. What integer do you get when you read the `float` 1 as a `uint32_t`? And what `float` is left when you add 1 to that integer?
:::

```c
#include <stdio.h>
#include <stdint.h>

union number {
    float f;
    uint32_t u;
};

int main(void) {
    union number n;
    n.f = 1.0f;
    printf("%u\n", n.u);
    n.u = n.u + 1;
    printf("%.9g\n", n.f);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/09-struct-6.json","config":{"etiqueta":"union","idea":"In a union all the fields start at +0 and share the bytes. Writing to one changes what you read in all of them.","titulo":"A float read as an integer"}}
```

The `float` 1 is stored with the bytes `00 00 80 3f`. Read as an unsigned integer, in little-endian, they are `0x3f800000`: 1,065,353,216. This is what the `float` from chapter 2 looks like internally: 1 sign bit, 8 for the exponent and 23 binary digits.

Line 13 adds 1 to the integer, that is, to the last of those 23 digits. The `float` moves on to the next number that can be stored after 1. `printf` prints it with 9 digits, 1.00000012, and the viewer says what it is exactly: 1.00000011920928955078125, which is 1 + 2⁻²³. No other `float` fits between the two.

`uint32_t`, from `<stdint.h>`, is an unsigned integer of exactly 32 bits, whatever the size of an `int` on each machine. In C, reading a field of a union other than the last one written is allowed: the same bytes are read with the other type. In C++, it isn't.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Putting data together | `struct student { … };` | `@dataclass class Student: …` | `struct Student { … }` |
| Copying into another variable | `b = a;` copies all the bytes | `b = a` doesn't copy: both names are the same object | `let b = a;` moves the card, and `a` can no longer be used |
| Comparing with `==` | It doesn't compile | Compares field by field | Compares field by field, if you ask for it with `#[derive(PartialEq)]` |
| Order in memory | The one in the code, with padding | You can't see it | The one the compiler chooses; `#[repr(C)]` asks for C's |
| `{char, double, char}` | 24 bytes | — | 16 bytes; 24 with `#[repr(C)]` |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. Rust places the fields where they leave the least padding, unless you ask it for C's order, which you need in order to share data with a C program.
:::

## Connections

- A row in a table is a card: columns with a name and a type. It is the `CREATE TABLE` in [chapter 5 of the SQL book](https://sql.antonychanes.com/en/chapters/changing-data).
- Chapter 11 chains cards together: a `struct` that stores, besides its data, the address of the next one. It is a linked list.

## What is still missing

All the cards in this chapter live on the stack, and how many there are is decided when you write the program: `Student students[3]`. What if it is the user who says how many students there are, when the program runs? What if the list grows while the program is working? You need memory that is requested and given back whenever the program wants. That is chapter 10: `malloc`, `realloc` and `free`.

## Exercises

1. **Counting bytes.** How big is `struct { char a; int b; char c; }`? What if you put the two `char`s together, before the `int`?

2. **The distance.** Define `struct point { double x; double y; };` and write `double distance(struct point a, struct point b)` with `sqrt`, from `<math.h>`. What does it give between (0, 0) and (3, 4)?

3. **One year older.** Write `void birthday(struct student *p)`, which adds 1 to the age. Why wouldn't `void birthday(struct student a)` do?

4. **An array inside a card.** `char a[4] = "Sun", b[4]; b = a;` doesn't compile. With `struct box { char t[4]; };`, does `struct box x = {"Sun"}, y; y = x;` compile? What is in `y.t`?

5. **The days of the week.** An **`enum`** gives names to a list of integers: `enum day { MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY };`. What is `WEDNESDAY`? And `sizeof(enum day)`?

6. **The dot or the arrow.** In `void raise_grade(struct student *p)`, someone writes `p.grade = p.grade + 1;`. What does GCC say?

::::{div}
:class: afondo
7. **Offsets.** `offsetof(type, field)`, from `<stddef.h>`, gives the offset of a field. Print it for the three fields of `struct untidy`. In an array `struct untidy v[2]`, at what offset from `v` does `v[1].grade` start?

8. **Comparing bytes.** Fill two `struct untidy`s with `memset`, one with zeros and the other with `0xff`, and then give the same values to their three fields. What does `memcmp(&d1, &d2, sizeof d1)` return? Why?
::::

## Answers

1. 12 bytes: `a` at `+0`, 3 of padding, `b` at `+4`, `c` at `+8` and 3 of padding at the end, because the size has to be a multiple of 4. With the two `char`s together, 8: `a` at `+0`, `c` at `+1`, 2 of padding and `b` at `+4`.
2. `double distance(struct point a, struct point b) { double dx = a.x - b.x, dy = a.y - b.y; return sqrt(dx * dx + dy * dy); }` gives 5. You have to compile with `-lm` at the end, to link the math library.
3. `void birthday(struct student *p) { p->age = p->age + 1; }`, and you call it with `birthday(&ana)`. With `struct student a`, the function gets a copy: it raises the age of the copy, and the copy disappears when the function returns.
4. It does compile: you can't assign an array, but you can assign a `struct`, and all its bytes are copied, array included. `y.t` is `"Sun"`. About the first one, GCC says `assignment to expression with array type`.
5. `WEDNESDAY` is 2: the names are numbered from 0. `sizeof(enum day)` is 4, like an `int`. You can set the values: `enum day { MONDAY = 1, … }` starts at 1.
6. `error: 'p' is a pointer; did you mean to use '->'?`. It says so for both `p.grade` on the line, and suggests the arrow. With a pointer, `p->grade`; with a card, `a.grade`.

::::{div}
:class: afondo
7. `offsetof` gives 0, 8 and 16. `struct untidy` takes up 24 bytes, so `v[1]` starts at `+24` and its `grade` starts at `+32`: also a multiple of 8. That is what the padding at the end is for.
8. A number other than 0: the cards aren't equal byte by byte. The fields match, but in the 14 bytes of padding one has zeros and the other `ff`, what each `memset` left there. Assigning a field doesn't touch the padding. `memcmp` only works for types without padding.
::::
