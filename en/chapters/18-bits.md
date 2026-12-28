---
title: Bits and bytes
subtitle: Every byte is eight switches
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

In chapter 2, every variable turned out to be a row of bytes: `int age = 17` is `11 00 00 00`, in hexadecimal and with the least significant byte first, and −1 is `ff ff ff ff`. Since then, the viewer has shown the bytes of everything.

But a byte isn't the smallest piece. It is 8 **bits**, eight switches that are 0 or 1, and C lets you read and change each one separately.

## The question

How do you write a number bit by bit? What happens to the bits when you change the sign or multiply by 2? And how do you turn a single bit on or off without touching the others?

## The idea

A number in **binary**, base 2, is written with zeros and ones, and each digit is worth twice as much as the one to its right: `1011` is 8 + 0 + 2 + 1 = 11. Since C23, you can write a number like that in the program, `0b1011`, and `printf` prints it in binary with `%b`.

Hexadecimal is shorthand for binary: each hexadecimal digit is exactly 4 bits, and each byte is two digits. `0xB` is `1011`, and `0xFF` is eight ones.

Six operators work bit by bit:

- `&` (“and”) gives a 1 where both numbers have a 1;
- `|` (“or”) gives a 1 where at least one of them has a 1;
- `^` (“exclusive or”) gives a 1 where the two bits are different;
- `~` flips them all;
- `<<` and `>>` shift them to the left or to the right.

With them and a **mask**, a number written to mark certain bits, you can turn on, turn off or read any bit.

## Building it

In this chapter, the viewer also shows the **bits** of each integer. They go with the most significant bit first, the way you write a number, in groups of 8: one group per byte. Notice that the bytes are still in memory order, with the least significant one first, so the groups of bits come out in the opposite order.

### 1 · Counting in binary

:::{tip} Predict
How do you write the numbers from 0 to 5 in binary? Which bit changes at each step?
:::

```c
#include <stdio.h>

int main(void) {
    for (unsigned int i = 0; i < 6; i++)
        printf("%u = %03b\n", i, i);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/18-bits-1.json","config":{"bits":true,"etiqueta":"binary","idea":"Counting in binary is counting with two digits: when a bit goes from 1 to 0, it carries one to the bit on its left.","titulo":"From 0 to 5"}}
```

The program prints `0 = 000`, `1 = 001`, `2 = 010`, `3 = 011`, `4 = 100` and `5 = 101`. `%03b` prints the number in binary with at least 3 digits, filling in with zeros at the front.

Look at the bits of `i` in memory when it goes from 3 to 4: `011` becomes `100`. It is the same thing that happens in decimal from 99 to 100: the units bit can't get to 2, it goes back to 0 and carries one, which in turn carries another.

`%b` is from C23. glibc, Ubuntu's C library, has had it since version 2.35, and the one in this book is 2.39.

### 2 · Flipping the bits

:::{tip} Predict
`~x` changes each 0 to 1 and each 1 to 0. If `x` is 5, what is `~x`? And `~x + 1`?
:::

```c
#include <stdio.h>

int main(void) {
    int x = 5;
    int y = ~x;
    int z = ~x + 1;
    printf("%d %d %d\n", x, y, z);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/18-bits-2.json","config":{"bits":true,"etiqueta":"two's complement","idea":"With two's complement, changing the sign means flipping all the bits and adding 1.","titulo":"−6 and −5"}}
```

`5` is 29 zeros and `101`. `~x` flips the 32 bits: 29 ones and `010`. With the most significant bit set to 1, the number is negative: it is −6. And `~x + 1` is −5, the opposite of 5.

This is **two's complement**, the way of storing negative numbers that, since C23, is the only one the C standard allows (chapter 2). In it, the most significant bit of an `int` is worth −2³¹ instead of +2³¹, and changing the sign is always the same thing: flip the bits and add 1. That is why −1 has all its bits set to 1.

### 3 · Shifting

:::{tip} Predict
`x` is 3. What is it after `x << 1`, and after `x << 3`? And `x >> 2`?
:::

```c
#include <stdio.h>

int main(void) {
    unsigned int x = 3;
    x = x << 1;
    x = x << 3;
    unsigned int y = x >> 2;
    int n = -8;
    int m = n >> 1;
    printf("%u %u %d\n", x, y, m);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/18-bits-3.json","config":{"bits":true,"etiqueta":"shifting","idea":"Moving the bits one place to the left multiplies by 2; to the right, it divides by 2.","titulo":"Multiplying without multiplying"}}
```

`3` is `11`. `x << 1` moves the bits one place to the left and a 0 comes in on the right: `110`, which is 6. `x << 3` moves them three more places: `110000`, 48. Each place to the left multiplies by 2. `x >> 2` moves them two places to the right, and the two on the right are lost: `1100`, 12, which is 48 divided by 4.

With a negative number, `>>` has a problem: what comes in on the left? The C standard leaves it up to each compiler. GCC copies the sign bit, so `-8 >> 1` gives −4, which is also −8 divided by 2 (with an odd number, `>>` rounds down and `/` toward zero). And shifting a number by as many places as it has bits, or more, isn't allowed: `x << 32` with a 32-bit `unsigned int` is **undefined behavior**, the topic of chapter 19.

### 4 · Flags in a single number

:::{tip} Predict
`permissions` stores three permissions, one in each bit. What does the program print?
:::

```c
#include <stdio.h>

#define READ 0b001u
#define WRITE 0b010u
#define EXECUTE 0b100u

int main(void) {
    unsigned int permissions = 0;
    permissions = permissions | READ | WRITE;
    permissions = permissions & ~WRITE;
    permissions = permissions ^ EXECUTE;
    if (permissions & READ)
        printf("can read\n");
    if (!(permissions & WRITE))
        printf("can't write\n");
    printf("%03b\n", permissions);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/18-bits-4.json","config":{"bits":true,"etiqueta":"masks","idea":"| turns bits on, & with ~ turns them off, ^ flips them and & reads them. Each one touches only the bits in its mask.","titulo":"Three permissions in three bits"}}
```

Each permission is one bit: `READ` is the units bit, `WRITE` the next one and `EXECUTE` the third. They are **flags**: each bit says yes or no to one thing.

- `| READ | WRITE` **turns on** both bits: `011`.
- `& ~WRITE` **turns off** one. `~WRITE` has all its bits set to 1 except the write one, and `&` leaves everything else as it was: `001`.
- `^ EXECUTE` **flips** a bit: if it was off, it turns it on: `101`. Another `^` like it would turn it off again.
- `permissions & READ` **reads** a bit: it gives 0 if it is off and something else if it is on, and in an `if`, anything that isn't 0 is true.

The program prints `can read`, `can't write` and `101`. The `u` in `0b001u` makes the mask `unsigned`: with bits, it is safer not to have a sign that could change when you flip them.

### 5 · Getting one byte out of a number

:::{tip} Predict
A color is stored in three bytes: red, green and blue. In `0xFF8800`, what is each one?
:::

```c
#include <stdio.h>

int main(void) {
    unsigned int color = 0xFF8800;
    unsigned int red = (color >> 16) & 0xFF;
    unsigned int green = (color >> 8) & 0xFF;
    unsigned int blue = color & 0xFF;
    unsigned int other = (blue << 16) | (green << 8) | red;
    printf("%u %u %u %06X\n", red, green, blue, other);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/18-bits-5.json","config":{"bits":true,"etiqueta":"bytes","idea":"With >> you bring the byte you want down to the far right, and with & 0xFF you clear everything else.","titulo":"Red, green and blue"}}
```

Each pair of hexadecimal digits is a byte: `FF`, `88` and `00`. To get the red, `color >> 16` brings its 8 bits down to the far right, and `& 0xFF` clears whatever is left to the left of them. It gives 255. The green comes down 8 places and is `0x88`, 136. The blue is already at the bottom: 0.

`other` does the opposite: it moves each byte up to its place with `<<` and joins them with `|`. With the red and the blue swapped, the program prints `255 136 0 0088FF`.

::::{div}
:class: afondo
### 6 · Inside a `float`

In chapter 9 we saw the bytes of 1.0f through a `union`. A `float` is 32 bits in three parts, according to the IEEE 754 standard: the most significant bit is the **sign**, the next 8 the **exponent**, and the lower 23 the **mantissa**. Except for zero and a few special cases, the number is (1 + mantissa / 2²³) · 2^(exponent − 127), with a minus sign in front if the sign bit is 1.

:::{tip} Predict
0.1 can't be written in binary with a finite number of digits, just as 1/3 can't be in decimal. What number does `0.1f` really store?
:::

```c
#include <stdio.h>
#include <stdint.h>
#include <string.h>

int main(void) {
    float f = 0.1f;
    uint32_t bits = 0;
    memcpy(&bits, &f, sizeof bits);
    uint32_t sign = bits >> 31;
    uint32_t exponent = (bits >> 23) & 0xFF;
    uint32_t mantissa = bits & 0x7FFFFF;
    printf("%u %u %06X\n", sign, exponent, mantissa);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/18-bits-6.json","config":{"bits":true,"etiqueta":"IEEE 754","idea":"A float is sign, exponent and mantissa. 0.1 doesn't fit exactly: what is stored is the closest number that fits in 32 bits.","titulo":"What 0.1f stores"}}
```

`memcpy` copies the 4 bytes of the `float` into a `uint32_t`, which is an unsigned integer of exactly 32 bits. That way you can read the bits with `>>` and `&`: `bits` is `0x3DCCCCCD`. The sign is 0, the exponent 123 and the mantissa `0x4CCCCD`.

The number is (1 + 0x4CCCCD / 2²³) · 2^(123 − 127), that is, 1.6000000238… · 2⁻⁴, and it gives 0.100000001490116119384765625: the “exactly” that the viewer shows next to `f`. It is the closest number to 0.1 that fits in a `float`. The `CCCC` of the mantissa are the endless repetition of 0.1 in binary, cut to 23 bits and rounded up in the last one.

To look at the bits of a `float` you use `memcpy` and not `*(uint32_t *) &f`: reading a `float` as if it were an integer through a pointer of another type breaks the rules of C, even if it often works. It is another case for chapter 19.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| How many bits an integer has | Fixed: 32 in an `int` | As many as it needs: `2**70` is `1180591620717411303424` | Fixed: `i32`, `u8`… |
| Going past the unsigned maximum | It wraps around: 252 + 6 in an `unsigned char` is 2 | There is no maximum | In debug mode, the program stops; `wrapping_add` wraps around |
| Writing in binary | `0b1011` and `%b` | `0b1011` and `bin(258)`, which gives `0b100000010` | `0b1011` and `{:b}`, which gives `100000010` |
| The bytes of 258 | With an `unsigned char *` | `(258).to_bytes(4, "little")`: `02 01 00 00` | `258i32.to_le_bytes()`: `[2, 1, 0, 0]` |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. In Python, an integer doesn't have a fixed number of bits, and negative numbers behave as if they had infinitely many 1s on the left: `-1 & 0xFF` gives 255. In Rust, if a `u8` is 252 and you add 6 to it, the program stops with `attempt to add with overflow` when it is compiled for debugging, which is how `rustc` compiles if you don't ask it to optimize. And `struct.pack("<f", 0.1)` gives, in Python, the same 4 bytes as C: `cd cc cc 3d`.
:::

## Connections

- The binary files in chapter 16 store the bytes in memory order. Another computer that stores them the other way around would read other numbers: exercise 8 shows how programs that talk over the network come to an agreement.
- In the project in chapter 27, your `malloc` will round each size up to a multiple of 16 with a mask, as in exercise 6.

## What is still missing

Twice in this chapter the same thing has come up: shifting a number by 32 places or more, and reading a `float` through a pointer to an integer, aren't allowed, even if the program compiles. And in chapter 2, going past the maximum of an `int` wasn't either. What does a program do with something the standard doesn't define, and what does GCC do when it believes that it can't happen? That is chapter 19, *Undefined behavior*.

## Exercises

1. **The bytes of a number.** In what order are the bytes of `int n = 0x12345678;` in memory? Check it by going through them with an `unsigned char *`.

2. **−5 in hexadecimal.** What does `printf("%08x\n", (unsigned) -5)` print? What are the 4 bytes of −5, in memory order? Check that `~5 + 1` gives −5.

3. **Even and a power of 2.** With `&`, write a condition that says whether `n` is even, and another one that says whether it is a power of 2, using `n & (n - 1)`. Try them with 1, 6, 8, 64 and 96.

4. **Counting ones.** Write `ones(x)`, which counts how many bits are set to 1 in an `unsigned int`, looking at the lowest one with `& 1` and shifting it with `>> 1`. How many does `0b10110` have? Compare it with `stdc_count_ones`, from `<stdbit.h>`.

5. **Turning on and off.** `x` is `0b1010`. What is it after `x = x ^ (1u << 2)`? And if you do it again?

6. **Masks for rounding.** With `x = 45`, what are `x & 0xF`, `x & ~7u` and `(x + 7) & ~7u`? What does each one do?

::::{div}
:class: afondo
7. **Two more `float`.** With the program in section 6, get the sign, the exponent and the mantissa of `1.0f` and of `-2.5f`. Check with the formula that they give those numbers.

8. **Network order.** Internet protocols send numbers with the most significant byte first. Write a function that says whether your computer is little-endian, looking at the first byte of an `unsigned int` that is 1. Then, which bytes does `htonl(258)`, from `<arpa/inet.h>`, have? And what does `ntohl` give when you call it with the result?
::::

## Answers

1. `78 56 34 12`: the least significant byte, `78`, goes first. `for (int i = 0; i < 4; i++) printf("%02x ", b[i]);` with `unsigned char *b = (unsigned char *) &n;`.
2. It prints `fffffffb`. In memory, `fb ff ff ff`. It is 5, `00000101` in the lowest byte, with its bits flipped (`11111010`) plus 1 (`11111011`, `fb`). `~5 + 1` gives −5.
3. Even: `(n & 1) == 0`, because the units bit is the only odd one. Power of 2: `n != 0 && (n & (n - 1)) == 0`. A power of 2 has a single bit set to 1, and subtracting 1 turns off that bit and turns on all the ones to its right, so they have none in common. 1 is odd and a power of 2; 6 is even and isn't one; 8 and 64 are even and powers of 2; 96 is even and isn't one.
4. `int ones(unsigned int x) { int n = 0; while (x != 0) { n = n + (x & 1); x = x >> 1; } return n; }`. `0b10110` has 3 ones, and `stdc_count_ones(0b10110u)` also gives 3. `<stdbit.h>` is from C23, and glibc has had it since version 2.39.
5. `1u << 2` is `0100`, and `^` flips that bit: `1110`, 14. If you do it again, it goes back to `1010`, 10. Doing `^` twice with the same mask leaves the number as it was.
6. `x & 0xF` is 13: it keeps the lowest 4 bits, which is the remainder of dividing by 16. `x & ~7u` is 40: it turns off the lowest 3 bits, and rounds down to a multiple of 8. `(x + 7) & ~7u` is 48: it rounds up to a multiple of 8.

::::{div}
:class: afondo
7. `1.0f` is `3F800000`: sign 0, exponent 127, mantissa 0, and (1 + 0) · 2⁰ = 1. `-2.5f` is `C0200000`: sign 1, exponent 128, mantissa `0x200000`, which is 0.25 · 2²³. It gives −(1 + 0.25) · 2¹ = −2.5. The complete solution is in [`checks/18-bits-h.c`](https://github.com/achanesespigares/c-acinstitut/blob/main/en/checks/18-bits-h.c).
8. `int is_little_endian(void) { unsigned int one = 1; unsigned char *b = (unsigned char *) &one; return b[0] == 1; }` gives 1 on x86-64. `htonl(258)` has the bytes `00 00 01 02`, with the most significant one first, and `ntohl` turns it back into 258. On a computer that already stores numbers this way, the two functions change nothing.
::::
