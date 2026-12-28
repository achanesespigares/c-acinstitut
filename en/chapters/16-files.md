---
title: Files
subtitle: What is left when the program ends
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Starting point

Everything a program does lives in its memory: the stack, the heap. When it ends, the system takes all of it back, and the words it counted or the grades it calculated disappear with it.

For something to last you have to write it outside, in a **file**: a row of bytes with a name, which the system keeps on the disk and which another program, or the same one tomorrow, can read again.

## The question

So far, each program's data was written in its code, and what it calculated went to the terminal and was lost. How does a C program write to a file, how does it read it afterward, and what happens along the way?

## The idea

In C, you use a file through a **`FILE *`**. `fopen` opens the file and returns the address of a `FILE`: a card kept by the C library with everything it needs in order to use it, including how far along the file it is. The usual functions have their version for files, with the `FILE *` as the first argument: `fprintf` and `fscanf` are `printf` and `scanf` for a file, and `fgets` reads a line. When you finish, `fclose` closes it.

Along the way there is a **buffer**: a piece of memory where the library gathers what you write before sending it to the disk, or where it keeps what it has read from the disk before handing it to you. Going to the disk costs much more than copying a few bytes in memory, so the library goes there rarely, and moves a lot each time. A file that has just been opened is fully buffered, unless it is connected to a terminal, in which case it is buffered line by line.

The terminal works through files too: `stdin`, `stdout` and `stderr` are three `FILE *` that are already open when the program starts. `printf(…)` is `fprintf(stdout, …)`.

## Building it

In all the programs in this chapter, the viewer shows, below the terminal, the files in the program's folder: what is really on the disk at each step. And in memory, each `FILE *` says which file it goes to, how far along it is and what is waiting in its buffer.

### 1 · Writing a file

:::{tip} Predict
After line 10, what is on the disk inside `grades.txt`?
:::

```c
#include <stdio.h>

int main(void) {
    FILE *f = fopen("grades.txt", "w");
    if (f == NULL) {
        perror("grades.txt");
        return 1;
    }
    fprintf(f, "Ana %.1f\n", 8.5);
    fprintf(f, "Biel %d\n", 7);
    fclose(f);
    printf("Saved\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/16-archivos-1.json","config":{"etiqueta":"fprintf","idea":"fprintf doesn't write to the disk: it leaves the text in the FILE's buffer. fclose empties it into the file and closes it.","titulo":"Two lines that wait"}}
```

The mode `"w"` on line 4 opens the file for writing: since `grades.txt` didn't exist, it creates it, and it appears empty in the files panel. If the file had existed, `"w"` would have emptied it all the same: it always starts from scratch.

Lines 9 and 10 write the two grades, but on the disk `grades.txt` is still empty. The text is in the buffer of `f`: `"Ana 8.5↵Biel 7↵"`, 15 bytes waiting. It is on line 11, with `fclose`, that the library sends them to the disk all at once and closes the file. After that, `f` points to a `FILE` that no longer exists, and it can't be used.

If `fopen` can't open the file, it returns `NULL`: that is why line 5 checks for it. `perror` prints to `stderr` the name you give it and the reason for the error.

### 2 · Reading line by line

This program finds `grades.txt` already written, with three lines, and reads it with `fgets`, which reads one line at a time.

:::{tip} Predict
How many bytes does the first `fgets` read from the disk? And the second one?
:::

```c
#include <stdio.h>

int main(void) {
    FILE *f = fopen("grades.txt", "r");
    if (f == NULL) {
        perror("grades.txt");
        return 1;
    }
    char line[32];
    int n = 0;
    while (fgets(line, sizeof line, f) != NULL) {
        n++;
        printf("%d: %s", n, line);
    }
    fclose(f);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/16-archivos-2.json","config":{"etiqueta":"fgets","idea":"The first fgets reads from the disk everything that fits in the buffer; the following ones only copy the next line from the buffer.","titulo":"One read from the disk, three lines"}}
```

It prints `1: Ana 8.5`, `2: Biel 7` and `3: Carla 9.25`. But look at the position of `f` on the disk: after the first `fgets` it is already at byte 26, the end. The library has read the whole file at once, because it fits in its buffer, and `fgets` has handed over only the first line. The other two `fgets` don't touch the disk: they copy from the buffer.

`fgets` reads up to the line break, which stays in `line`, or until the array is full except for one byte, for the zero at the end. When there is nothing left, it returns `NULL`, and `f` says that it has reached the end: the loop on line 11 finishes.

### 3 · Reading with a format

`fscanf` is `scanf` for a file: it reads the data according to a format and returns how many values it has managed to store.

:::{tip} Predict
What does `fscanf` return on each pass? And when there is nothing left?
:::

```c
#include <stdio.h>

int main(void) {
    FILE *f = fopen("grades.txt", "r");
    if (f == NULL) {
        perror("grades.txt");
        return 1;
    }
    char name[16];
    double grade, sum = 0;
    int n = 0;
    while (fscanf(f, "%15s %lf", name, &grade) == 2) {
        sum += grade;
        n++;
    }
    fclose(f);
    printf("%d grades, average %.2f\n", n, sum / n);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/16-archivos-3.json","config":{"etiqueta":"fscanf","idea":"fscanf returns how many values it has read. The loop goes on as long as it reads the two it expects from each line.","titulo":"Three grades and their average"}}
```

It prints `3 grades, average 8.25`. On each pass, `%15s` reads a word, the name, and `%lf` a `double`, the grade: `fscanf` returns 2, and the loop goes on. It skips the spaces and the line breaks by itself. On the fourth pass there is nothing left, and it returns `EOF`, which is −1: it isn't 2, and the loop ends.

The `15` in `%15s` is the size of `name` minus one: without it, a name of 20 letters would go outside the array, like the `strcpy` in chapter 8. And comparing with `== 2`, and not with `!= EOF`, also protects you from a badly written line: if a grade weren't a number, `fscanf` would return 1, and the loop would stop instead of going around with old data.

### 4 · Reading without checking

:::{tip} Predict
This program looks for `grades.txt` in a folder where it isn't. What happens on line 6?
:::

```c
#include <stdio.h>

int main(void) {
    FILE *f = fopen("grades.txt", "r");
    char line[32];
    fgets(line, sizeof line, f);
    printf("%s", line);
    fclose(f);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/16-archivos-4.json","config":{"etiqueta":"not checking for NULL","idea":"If fopen can't open the file, it returns NULL. Using that NULL as if it were a FILE breaks the program.","titulo":"A file that isn't there"}}
```

`fopen` doesn't find the file: it returns `NULL`, and `f` stores it. Line 6 passes that `NULL` to `fgets`, which tries to read from the `FILE` at address 0. `SIGSEGV`, inside the C library: it doesn't get to print anything.

A file that can't be opened isn't unusual: it doesn't exist, it has another name, you don't have permission to read it. That is why, after each `fopen`, comes the check from the previous programs, and `perror` explains what has happened: here it would have printed `grades.txt: No such file or directory`.

### 5 · What stays in the buffer

:::{tip} Predict
The program writes `step 1`, sends it to the disk with `fflush`, writes `step 2` and crashes on line 11. What is left in `log.txt`?
:::

```c
#include <stdio.h>

int main(void) {
    FILE *f = fopen("log.txt", "w");
    if (f == NULL)
        return 1;
    fprintf(f, "step 1\n");
    fflush(f);
    fprintf(f, "step 2\n");
    int *p = NULL;
    *p = 3;
    fclose(f);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/16-archivos-5.json","config":{"etiqueta":"fflush","idea":"What is in the buffer when the program crashes never reaches the disk. fflush sends it earlier, without closing the file.","titulo":"A step that isn't saved"}}
```

`fflush`, on line 8, empties the buffer onto the disk without closing the file: in the panel, `log.txt` now has `step 1`. Line 9 leaves `step 2` in the buffer, and line 11 writes to address 0: `SIGSEGV`. The program dies without getting to the `fclose`, and only `step 1` is left on the disk. `step 2` has been lost along with the program's memory.

If a program ends well, by returning from `main` or with `exit`, the library empties and closes all the files that are still open. If it is killed by a signal, it doesn't. That is why a program that keeps a log of what it does, to find out where it crashes, calls `fflush` after each important line, or writes to `stderr`, which doesn't wait.

::::{div}
:class: afondo
### 6 · Bytes instead of text

`fprintf` writes numbers as text: `8.5` is three characters. `fwrite` writes the bytes in memory as they are, without converting anything, and `fread` reads them the same way. A file like this is **binary**: you can't read it with an editor, but it is written and read without conversions, and every record is the same size, so you can jump straight to the one you want with `fseek`.

:::{tip} Predict
The file stores two `struct grade`s of 16 bytes. How big is it? What does the `fread` on line 20 read?
:::

```c
#include <stdio.h>

struct grade {
    char name[8];
    double value;
};

int main(void) {
    struct grade grades[2] = {{"Ana", 8.5}, {"Biel", 7}};
    FILE *f = fopen("grades.bin", "wb");
    if (f == NULL)
        return 1;
    fwrite(grades, sizeof(struct grade), 2, f);
    fclose(f);
    struct grade loaded;
    f = fopen("grades.bin", "rb");
    if (f == NULL)
        return 1;
    fseek(f, sizeof(struct grade), SEEK_SET);
    fread(&loaded, sizeof(struct grade), 1, f);
    fclose(f);
    printf("%s %.1f\n", loaded.name, loaded.value);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/16-archivos-6.json","config":{"etiqueta":"binary","idea":"fwrite copies the bytes in memory to the file as they are. Since every record is the same size, fseek jumps straight to the one you want.","titulo":"Two records of 16 bytes"}}
```

`grades.bin` is 32 bytes: the two `struct`s, byte by byte, as they were in memory. You can see them in the panel: `41 6e 61 00`, which is “Ana” and its zero, the zeros that fill it up to 8 bytes, and then `00 00 00 00 00 00 21 40`, which are the 8 bytes of the `double` 8.5, with the least significant byte first. The number isn't written as text anywhere.

`fseek(f, sizeof(struct grade), SEEK_SET)` sets the position to byte 16, without reading anything that comes before, and `fread` reads the 16 bytes of the second record into `loaded`: it prints `Biel 7.0`. With a text file, to get to the second line you would have to read the first one, because each line is as long as it is.

The price is that the file depends on the machine: the size of each type, the order of the bytes, the padding of the `struct` (chapter 9). Another computer, or another compiler, could read something else. The `b` in `"wb"` and `"rb"` changes nothing on Linux; on Windows it keeps the line-break bytes from being touched.
::::

:::{admonition} The same idea in three languages
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Opening | `fopen`, which returns a `FILE *` or `NULL` | `open()`, which raises `FileNotFoundError` if it doesn't exist | `File::open()`, which returns a `Result`: `Err` if it doesn't exist |
| Reading line by line | `fgets` into an array | `for line in f:` | `BufReader::new(f).lines()` |
| Closing | `fclose`, by hand | When the `with` block ends | When the variable goes out of scope |
| The buffer | Always; `fflush` empties it | Always; `f.flush()` | `File` has none; `BufWriter` does, and it is emptied when it goes out of scope |

Checked with GCC 15.2, Python 3.13 and Rust 1.97. Opening a file that doesn't exist gives, in Python, `FileNotFoundError: [Errno 2] No such file or directory: 'grades.txt'`, and in Rust, an `Err` that says `No such file or directory (os error 2)`: the same system error 2 as in C, `ENOENT`, with three ways of telling you. Neither of them lets you use the file without first checking whether it has been opened.
:::

## Connections

- The project in chapter 26 reads a whole book from a text file, word by word, to count the words with the hash table from chapter 14.
- The `ctid` values in [chapter 18 of the SQL book](https://sql.antonychanes.com/en/chapters/indexes), such as `(90,96)`, mean page 90 of the table's file and row 96 inside it: PostgreSQL stores each table in a binary file of pages that are all the same size and jumps to the one it needs, like the `fseek` in section 6.

## What is still missing

The `FILE` is a card kept by the C library, but it isn't the one that talks to the disk: underneath, `fopen`, `fflush` and `fclose` ask the operating system to open, write and close, with file numbers (the descriptor 3 that the viewer shows in `f`) and system calls. What is there between a C program and the system that runs it, and what does the compiler do with what you write before it gets there? That is Part IV, C on the inside, which starts in chapter 17.

## Exercises

1. **Adding.** After running the program in section 1, open `grades.txt` with `"a"` and write `Carla 9.25`. How many lines does the file have? And if you open it with `"w"`?

2. **Saying what went wrong.** Write a program that opens `grades.txt` for reading, checks for `NULL` and, if it fails, prints the error with `perror` and ends with code 1. Try it in a folder where the file isn't there.

3. **Counting characters.** With `fgetc`, count how many characters and how many lines `grades.txt` has (the one in section 2). Why does the variable that receives what `fgetc` returns have to be an `int` and not a `char`?

4. **A short array.** Change `line` in section 2 to `char line[8]`. How many “lines” does it count now? Why?

5. **Copying.** Write a program that copies `grades.txt` to `copy.txt` line by line, with `fgets` and `fputs`. Are they the same size?

6. **Without `fclose`.** Remove the `fclose` in section 1. Is anything left on the disk? Why here and not in section 5?

::::{div}
:class: afondo
7. **Text versus binary.** Write the two grades from section 6 as text, with `fprintf(f, "%s %.1f\n", …)`. How big is the text file? And the binary one? Which one can be read on another computer without surprises?

8. **The size.** With `fseek(f, 0, SEEK_END)` and `ftell(f)`, work out how big `grades.bin` is, and how many records it has without reading them.
::::

## Answers

1. With `"a"`, what is new goes at the end: 3 lines, `Ana 8.5`, `Biel 7` and `Carla 9.25`. With `"w"`, the file is emptied when you open it and only `Carla 9.25` is left.
2. `FILE *f = fopen("grades.txt", "r"); if (f == NULL) { perror("grades.txt"); return 1; }`. In a folder without the file it prints `grades.txt: No such file or directory` and ends with code 1.
3. `int c, characters = 0, lines = 0; while ((c = fgetc(f)) != EOF) { characters++; if (c == '\n') lines++; }` gives 26 characters and 3 lines. `fgetc` returns an `int`: any byte, from 0 to 255, or `EOF`, which is −1 and isn't any of them. In a signed `char`, the byte 255 would be mistaken for `EOF` and the reading would stop too soon; in an unsigned one, `EOF` couldn't be stored and the loop would never stop.
4. It counts 5. `fgets` reads at most 7 characters and the zero. “Ana 8.5↵” has 8, so it arrives in two pieces: `Ana 8.5` and, on its own, the line break. “Biel 7↵” just fits. “Carla 9.25↵” arrives as `Carla 9` and `.25↵`. To count real lines, you have to check whether each piece ends in `'\n'`.
5. `while (fgets(line, sizeof line, source) != NULL) fputs(line, copy);`, with both files opened and closed. Both are 26 bytes.
6. Yes: when `main` returns, the library empties and closes the open files, and `grades.txt` has its two lines. In section 5, the program is killed by a signal and doesn't return from `main`. Even so, it is a good idea to close each file as soon as you finish with it: there is a limit on the number of files open at the same time, and a write error may not show up until `fclose` returns it.

::::{div}
:class: afondo
7. The text one is 17 bytes, `Ana 8.5↵Biel 7.0↵`, and the binary one is 32. Here the text wins, because the numbers are short and the names don't take up their 8 bytes. And any program on any computer reads the text one the same way; the binary one can only be read by a program that has the same `struct`, with the same sizes, the same padding and the same byte order.
8. `fseek(f, 0, SEEK_END); long size = ftell(f);` gives 32, and 32 / `sizeof(struct grade)` = 2 records. The complete solution is in [`checks/16-files-h.c`](https://github.com/achanesespigares/c-acinstitut/blob/main/en/checks/16-files-h.c).
::::
