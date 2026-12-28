---
title: Strings
subtitle: A zero at the end
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

A telegram had no periods: every sentence ended with the word STOP. Whoever read it didn't need to know beforehand how many words it had. They read until they found a STOP, and then they knew that the sentence was over. The telegram didn't have its length written anywhere: it had a mark at the end.

## The question

Text in C is an array of `char`, and chapter 7 showed that an array doesn't know how many elements it has. So how does `printf("%s", name)` know where the name ends?

## The idea

In C, a **string** is a row of `char` that ends in a byte that is **zero**, the character `'\0'`. It is the telegram's STOP. Nobody stores the length: whoever goes through the string moves forward until they find the zero.

```c
char s[] = "Home";
```

takes up 5 bytes, not 4: `'H'`, `'o'`, `'m'`, `'e'` and the `'\0'`, which C adds by itself at the end of any text in double quotes. The `strlen` function, from `<string.h>`, counts the characters before the zero: 4.

## Building it

### 1 · A zero at the end

:::{tip} Predict
What does line 8 print, after a `'\0'` is put in `s[2]`?
:::

```c
#include <stdio.h>
#include <string.h>

int main(void) {
    char s[] = "Home";
    printf("%s %zu %zu\n", s, sizeof(s), strlen(s));
    s[2] = '\0';
    printf("%s %zu %zu\n", s, sizeof(s), strlen(s));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/08-cadenas-1.json","config":{"etiqueta":"'\\0'","idea":"A string is an array of char that ends in a zero byte. Whatever comes after the first zero doesn't count, even if it is still in memory.","titulo":"Five bytes for four letters"}}
```

Open the array in the viewer: five bytes, `48 6f 6d 65 00`. They are the codes for H, o, m and e, and a 0. `sizeof(s)` counts all five; `strlen(s)` counts the four before the zero.

On line 7, `s[2] = '\0'` puts a zero where the `m` was. Now the string ends there: `printf` prints `Ho` and `strlen` gives 2. But the array still measures 5 bytes, and the `e` is still in `s[3]`. Nobody is going to read it, because everyone stops at the first zero.

Look at the quotes. `'H'` is a character, a number. `"H"` is a string: two bytes, the `H` and its zero.

### 2 · Counting up to the zero

`strlen` isn't magic: it is a loop that moves forward to the zero. You can write it with a pointer.

:::{tip} Predict
Where does the arrow of `p` go, step by step? What does `p - s` return?
:::

```c
#include <stdio.h>

int length(const char *s) {
    const char *p = s;
    while (*p != '\0')
        p++;
    return p - s;
}

int main(void) {
    char city[] = "Rio";
    printf("%d\n", length(city));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/08-cadenas-2.json","config":{"etiqueta":"strlen by hand","idea":"Going through a string means moving a pointer forward, character by character, until it gets to the zero. The length is the distance covered.","titulo":"A pointer looking for the end"}}
```

`p` starts at `city[0]` and moves forward one box on each pass: `city[1]`, `city[2]`, `city[3]`. The zero is in `city[3]`, and the loop stops. The distance between `p` and the beginning is 3: the length.

`const char *s` means that `length` promises not to change the characters: it only reads them. If it tried to write `*s = 'r'`, GCC wouldn't compile it.

This is why `strlen` takes longer the longer the string is: it has to go through all of it every time. In a loop that calls `strlen(s)` on every pass, the program goes through the string over and over again.

### 3 · Text you can't change

There are two ways to have `"Home"` in a variable, and they aren't the same.

:::{tip} Predict
Both variables seem to store `"Home"`. What happens when you change the first letter of each one?
:::

```c
#include <stdio.h>

int main(void) {
    char s[] = "Home";
    char *p = "Home";
    s[0] = 'h';
    printf("%s\n", s);
    p[0] = 'h';
    printf("%s\n", p);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/08-cadenas-3.json","config":{"etiqueta":"literal","idea":"char s[] copies the text into an array of its own, on the stack. char *p points to the original text, which lives in an area of memory that can't be written to.","titulo":"Copy or original"}}
```

`char s[] = "Home"` creates an array of 5 bytes on the stack and **copies** the text into it. It belongs to `main`, and it can be changed: `home`.

`char *p = "Home"` doesn't copy anything: `p` is a pointer, 8 bytes, that points to the original text. Look at its arrow: it doesn't go to the stack, it goes to an area of the program's memory that the system marks as **read-only**, where text written in quotes lives. On line 8, the program tries to write there, and the system stops it with `SIGSEGV`.

GCC doesn't warn you with `-Wall -Wextra`. That is why, when a pointer points to text in quotes, you declare it as `const char *p`: then `p[0] = 'h'` no longer compiles.

### 4 · A string that doesn't fit

`strcpy(destination, source)` copies one string into another, zero included. It doesn't know how big the destination is: it copies up to the zero of the source.

:::{tip} Predict
`tiny` has room for 4 bytes, and `"Barcelona"` needs 10. What happens?
:::

```c
#include <stdio.h>
#include <string.h>

int main(void) {
    char tiny[4];
    strcpy(tiny, "Barcelona");
    printf("%s\n", tiny);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/08-cadenas-4.json","config":{"etiqueta":"overflow","idea":"strcpy doesn't know the size of the destination. If the source doesn't fit, it writes past the end of the array, over whatever is next to it.","titulo":"Barcelona in four bytes"}}
```

GCC sees it coming and warns you in amber: `writing 10 bytes into a region of size 4 overflows the destination`. It compiles anyway. When the program runs, `strcpy` writes the 10 bytes: the first 4 in `tiny`, `Barc`, and the other 6 on top of whatever came after it. `printf` prints the whole of `Barcelona`, because it looks for the zero, and the zero is outside the array. And on the way out of `main`, the canary from chapter 7 has been overwritten: `stack smashing detected`.

This is a ***buffer overflow***. With text typed by the user, whoever controls the extra bytes controls what gets overwritten. For decades it has been the most common way to attack a C program.

### 5 · Copying without going too far

The safe way is to tell the function how much room there is. `snprintf` prints with a format, like `printf`, but into an array, and never more than the bytes it is given, zero included. It returns how many characters it **would have** written if there had been room.

:::{tip} Predict
What is left in `buf`? What is `n`?
:::

```c
#include <stdio.h>

int main(void) {
    char buf[8];
    int n = snprintf(buf, sizeof(buf), "%s", "Barcelona");
    if (n >= (int) sizeof(buf))
        printf("Cut short: %s (%d needed)\n", buf, n + 1);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/08-cadenas-5.json","config":{"etiqueta":"snprintf","idea":"Given the size of the destination, snprintf cuts the string so that it fits, with its zero, and lets you know by returning how long the whole string would have been.","titulo":"Cutting instead of overflowing"}}
```

8 bytes fit in `buf`: 7 letters, `Barcelo`, and the zero. `n` is 9, the length of `"Barcelona"`, and that is how the program knows that it has cut the string and that it needed 10 bytes. Nothing has been written outside `buf`.

GCC warns you here too, `output truncated`, because it can see both sizes when it compiles. This time the warning is only for information: cutting is exactly what `snprintf` is meant to do, and the program checks for it with the `if`.

`strncpy`, which has a similar name, isn't the safe version of `strcpy`: if the source doesn't fit, it doesn't add the final zero. `snprintf` always does.

::::{div}
:class: afondo
### 6 · Bytes that aren't letters

A `char` is a byte, and 256 values fit in a byte. Letters with accents, the ñ and almost everything that isn't English don't fit in the ASCII table, which only goes up to 127. Today text is stored in **UTF-8**: the ASCII letters take up 1 byte, as always, and the rest take up between 2 and 4.

:::{tip} Predict
`"Zoë"` has three letters. What do `strlen` and `sizeof` give?
:::

```c
#include <stdio.h>
#include <string.h>

int main(void) {
    char s[] = "Zoë";
    printf("%s %zu %zu\n", s, strlen(s), sizeof(s));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/08-cadenas-6.json","config":{"etiqueta":"UTF-8","idea":"In UTF-8, the ë takes up two bytes. strlen counts bytes, not letters.","titulo":"Three letters, four bytes"}}
```

`strlen` gives 4 and `sizeof` gives 5. The bytes are `5a 6f c3 ab 00`: the `Z`, the `o`, the `ë` in two bytes, `c3 ab`, and the zero. `strlen` counts bytes up to the zero, not letters. And since `char` is signed on x86-64, the viewer shows those two bytes as −61 and −85: the same bytes, read with a sign, as in chapter 2.

One more curiosity. Is `"Home" == "Home"` true? GCC warns you that the comparison `results in unspecified behavior`: `==` compares the addresses of the two strings, not their letters. With GCC, it gives 1, because it stores a single copy of each repeated string and both point to the same place. Another compiler could store two copies. To compare the letters there is `strcmp(a, b)`, which gives 0 if they are equal.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| A string | `char s[] = "Home";`, an array with a zero at the end | `s = "Home"`, an object that stores its length | `let s = "Home";`, a piece of text that stores its length |
| Length of `"Zoë"` | `strlen`: 4, in bytes | `len("Zoë")`: 3, in characters | `"Zoë".len()`: 4, in bytes; `.chars().count()`: 3 |
| Changing a letter | Yes, if it is an array of your own | No: strings can't be changed, you create another one | Only in a `String` of your own |
| Copying into a place that is too small | `strcpy` overflows; `snprintf` cuts | There is no small place: you get a new string of the size it needs | There is no small place: a `String` grows by itself |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. Python and Rust store the length next to the text, instead of a mark at the end: you don't have to go through anything to know it, and there is no zero to lose.
:::

## Connections

- The regular expressions and text functions in [chapter 14 of the SQL book](https://sql.antonychanes.com/en/chapters/text) count characters, not bytes: `length('Zoë')` gives 3 in PostgreSQL.
- Reading a text file line by line, with strings that come from outside, is chapter 16. And the first project counts the words of a whole book.

## What is still missing

Everything we have stored so far is single numbers, or rows of numbers of the same type. But a student's card has a name (a string), an age (an integer) and an average grade (a `double`). Can you put data of different types together in a single variable? And how are they laid out in memory, one after another? That is chapter 9: `struct`.

## Exercises

1. **Bytes and letters.** What do `sizeof` and `strlen` give for `char t[10] = "Sun";`?

2. **Counting vowels.** Write `int vowels(const char *s)`, which counts the unaccented lowercase vowels in a string. Try it with `"education"`.

3. **Uppercase.** Write `void uppercase(char *s)`, which changes each lowercase letter (from `a` to `z`) to its uppercase version. Hint: in ASCII they are 32 positions apart. Use it with an array, not with a literal: why?

4. **Comparing.** What does `strcmp("abc", "abd")` return: a negative number, zero or a positive one? And `strcmp("Zeta", "alpha")`?

5. **Joining two strings.** With `snprintf`, build the text `Hello, Tony` in a `char greeting[32]` from `"Hello"` and a `const char *name = "Tony"`.

6. **One zero short.** What is odd about `char s[4] = "Home";`? Does it compile? What is in `s[3]`?

::::{div}
:class: afondo
7. **Letters in UTF-8.** Write a function that counts the **letters** of a UTF-8 string, not the bytes. Hint: in UTF-8, the bytes that continue a letter start with the bits `10`, that is, `(c & 0xC0) == 0x80`. How many letters does `"Zoë"` have? And `"Piñata, café"`?

8. **Just one `"Home"`?** Compile a program with `const char *a = "Home";` and `const char *b = "Home";`, and print `a == b` and `strcmp(a, b) == 0`. What does each one give, and why can't you rely on the first one?
::::

## Answers

1. `sizeof(t)` is 10, the size of the array, and `strlen(t)` is 3. The 6 bytes left over after `Sun` and its zero are filled with zeros too.
2. `int vowels(const char *s) { int n = 0; for (; *s != '\0'; s++) if (*s == 'a' || *s == 'e' || *s == 'i' || *s == 'o' || *s == 'u') n++; return n; }`. `"education"` has 5.
3. `void uppercase(char *s) { for (; *s != '\0'; s++) if (*s >= 'a' && *s <= 'z') *s -= 32; }`. With `char t[] = "home";` it leaves `HOME`. With a literal, `uppercase("home")`, the program stops with `SIGSEGV`: a literal is in read-only memory.
4. Negative: `strcmp` compares the strings letter by letter, using each letter's code, and at the third one, `'c'` (99) comes before `'d'` (100). `strcmp("Zeta", "alpha")` is negative too: `'Z'` is 90 and `'a'` is 97. For `strcmp`, all the uppercase letters come before all the lowercase ones.
5. `snprintf(greeting, sizeof(greeting), "%s, %s", "Hello", name);` leaves `Hello, Tony` in `greeting`.
6. It compiles: in C, if the array is just big enough for the letters, the letters are copied and the zero is left out. But GCC 15 warns you with `-Wextra`: `initializer-string for array of 'char' truncates NUL terminator`. `s[3]` is the `e`, and `s` isn't a string: `strlen(s)` would go on reading past the end of the array. In C++, the same line is an error.

::::{div}
:class: afondo
7. `int letters(const char *s) { int n = 0; for (; *s != '\0'; s++) if ((*s & 0xC0) != 0x80) n++; return n; }` counts the bytes that **start** a letter. `"Zoë"` has 3 letters (4 bytes) and `"Piñata, café"` has 12 (14 bytes).
8. With GCC 15, `a == b` gives 1 and so does `strcmp(a, b) == 0`. The first one compares addresses, and it gives 1 only because GCC has stored a single copy of `"Home"`. The standard doesn't require it: with another compiler, or other options, it could give 0. The second one compares letters, and it always gives 1.
::::
