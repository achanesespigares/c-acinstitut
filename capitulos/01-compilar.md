---
title: Compilar y ejecutar
subtitle: Del texto que escribes al programa que funciona
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

Tienes una receta escrita en español y una amiga que solo habla japonés. Hay dos formas de ayudarla. Puedes sentarte a su lado y traducirle cada paso en voz alta mientras cocina: si la receta tiene un error en el paso 7, lo descubrís al llegar al paso 7. O puedes traducir la receta entera antes, de principio a fin, y darle el papel en japonés: si algo no se entiende, lo descubres tú al traducir, antes de que ella encienda el fuego.

Python hace lo primero. C hace lo segundo.

## La pregunta

¿Qué pasa entre escribir un programa en C y verlo funcionar? ¿Y qué pasa cuando hay un error?

## La idea

El procesador de un ordenador no entiende C. Entiende **código máquina**: instrucciones muy sencillas, escritas como números. Un programa en C es un texto, y para que funcione hay que traducirlo entero a código máquina. El traductor se llama **compilador**, y en este libro es **GCC**.

Por eso en C hay dos momentos, y conviene no confundirlos.

1. **Compilar.** GCC lee el archivo `programa.c` de arriba abajo, comprueba que está bien escrito y, si lo está, crea un archivo nuevo, `programa`, con el código máquina. Si encuentra un error, lo dice y no crea nada.
2. **Ejecutar.** Pones en marcha `programa`. A partir de aquí, GCC ya no está: el procesador ejecuta el código máquina.

En una terminal de Linux o de Mac, los dos momentos son dos órdenes:

```text
gcc -Wall -Wextra -g -O0 programa.c -o programa
./programa
```

La primera compila. Las opciones `-Wall -Wextra` le piden a GCC que avise de todo lo sospechoso, `-g` guarda lo que necesita gdb para seguir el programa línea a línea y `-O0` le dice que no reordene ni quite nada al traducir. `-o programa` es el nombre del archivo que crea. La segunda orden ejecuta el programa: `./` quiere decir «el que está en esta carpeta».

:::{important} Un error al compilar no es un error al ejecutar
Si GCC encuentra un error, no hay programa: no se ha ejecutado ni una línea. Un error al ejecutar es otra cosa: el programa existe y ha empezado a funcionar. Los dos salen en la terminal, pero pasan en momentos distintos.
:::

## Construcción

### 1 · Hola, mundo

El programa más pequeño que hace algo visible. Tiene tres partes.

- `#include <stdio.h>` trae las declaraciones de la biblioteca de entrada y salida, la que sabe escribir en la terminal. Entre ellas está `printf`.
- `int main(void)` es la **función principal**. Todo programa en C empieza por `main`, esté donde esté en el archivo. Lo que hace va entre llaves.
- `printf` escribe un texto. `\n` dentro del texto es un salto de línea. `return 0;` termina `main` y devuelve un 0, que quiere decir «todo ha ido bien».

Cada instrucción acaba en punto y coma.

:::{tip} Predice
¿Cuántas líneas se van a ejecutar? ¿Qué hay en la memoria mientras tanto?
:::

```c
#include <stdio.h>

int main(void) {
    printf("Hola, mundo\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/01-compilar-1.json","config":{"etiqueta":"printf","idea":"GCC traduce el archivo entero antes de ejecutar nada. Después, el programa empieza por main: una línea escribe, la otra termina.","titulo":"Hola, mundo"}}
```

Se ejecutan dos líneas, las dos de `main`. Las demás no son instrucciones: `#include` le habla a GCC, no al programa, y las llaves solo marcan dónde empieza y dónde acaba `main`.

En la pila hay un único marco, el de `main`, y está vacío: este programa no tiene variables. Las tendrá en el capítulo 2.

Fíjate en la terminal. Antes de `./programa` está la orden de GCC, y GCC no dice nada. En C, que el compilador no diga nada es una buena noticia.

### 2 · Escribir números

`printf` también escribe números. En el texto se pone `%d` donde va un número entero, y los números van después, separados por comas, en el mismo orden. Se llaman **especificadores de formato**: `%d` para un entero y `%f` para un número con decimales.

:::{tip} Predice
¿Cuánto vale `7 / 2` en C?
:::

```c
#include <stdio.h>

int main(void) {
    printf("%d + %d = %d\n", 2, 3, 2 + 3);
    printf("7 / 2 = %d\n", 7 / 2);
    printf("7 / 2.0 = %f\n", 7 / 2.0);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/01-compilar-2.json","config":{"etiqueta":"%d y %f","idea":"Cada % del texto se cambia por el siguiente valor de la lista. La cuenta se hace antes de escribir, y el tipo de los números decide cómo se hace.","titulo":"Números en printf"}}
```

`7 / 2` da **3**. `7` y `2` son enteros, y la división entre dos enteros da un entero: se quitan los decimales, sin redondear. Basta con que uno lleve decimales, `2.0`, para que la cuenta dé 3.5. `%f` lo escribe con seis decimales: `3.500000`.

:::{important} El tipo de un número depende de cómo lo escribes
`2` es un entero, un `int`; `2.0` es un número con decimales, un `double`. Para ti son el mismo número, pero para C son de tipos distintos, y el tipo decide cómo se hace la cuenta. Es la historia de todo el capítulo 2.
:::

### 3 · Un punto y coma de menos

Ahora un error. Falta el punto y coma al final del `printf`.

:::{tip} Predice
¿En qué línea dirá GCC que está el error?
:::

```c
#include <stdio.h>

int main(void) {
    printf("Hola, mundo\n")
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/01-compilar-3.json","config":{"etiqueta":"error de GCC","idea":"GCC lee el archivo entero antes de crear el programa. Si algo no está bien escrito, no hay programa que ejecutar.","titulo":"Un error al compilar"}}
```

GCC no ha creado el programa, así que no hay nada que ejecutar: no hay pila, ni terminal con salida. Solo su mensaje, que se lee así:

- `programa.c:4:28` es el archivo, la línea y la columna.
- `error: expected ';' before 'return'` es el error: esperaba un punto y coma antes de `return`.
- Debajo copia la línea y marca la columna con `^`. Incluso propone el arreglo: el `;` que falta.

GCC escribe sus mensajes en inglés. En este libro los verás tal cual, como los verás en tu ordenador. En el [Laboratorio](laboratorio.md), además, cada uno sale explicado en castellano. Y lee siempre **el primer error** primero: un error puede provocar otros detrás.

### 4 · Sin `#include`

Otro error, más sutil: el programa usa `printf` pero no tiene el `#include <stdio.h>`.

```c
int main(void) {
    printf("Hola, mundo\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/01-compilar-4.json","config":{"etiqueta":"declaración implícita","idea":"Para usar una función, GCC tiene que saber antes cómo es. Eso es lo que trae el #include.","titulo":"Una función sin declarar"}}
```

`implicit declaration of function 'printf'`: GCC encuentra un nombre que nadie le ha presentado. No sabe qué recibe `printf` ni qué devuelve, y se niega a adivinarlo. Debajo, una nota dice cómo arreglarlo: `include '<stdio.h>'`.

Esto no siempre fue un error. Durante décadas, los compiladores de C se lo tragaban con un aviso, y el programa funcionaba casi siempre. Ese «casi» era el problema, y desde GCC 14 es un error.

### 5 · Lo que devuelve `main`

`main` devuelve un número, y ese número le llega a quien puso en marcha el programa: es el **código de salida**. 0 quiere decir que todo ha ido bien; cualquier otro, que algo ha fallado, y cada programa decide qué significa cada número.

```c
#include <stdio.h>

int main(void) {
    printf("Algo ha ido mal\n");
    return 3;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/01-compilar-5.json","config":{"etiqueta":"return 3","idea":"El return de main no escribe nada: el número le llega a la terminal, que lo guarda para quien lo quiera mirar.","titulo":"El código de salida"}}
```

El programa no escribe el 3: lo devuelve. En una terminal, la orden `echo $?` enseña el código de salida del último programa:

```text
$ ./programa
Algo ha ido mal
$ echo $?
3
```

Los programas de la terminal lo usan para encadenarse. Con `./programa && echo listo`, el segundo solo se ejecuta si el primero termina con 0. Con este programa, `listo` no sale.

::::{div}
:class: afondo
### 6 · Las cuatro etapas de GCC

`gcc programa.c -o programa` parece un solo paso, pero son cuatro, y GCC puede pararse después de cualquiera de ellas.

1. **Preprocesar** (`gcc -E`). Hace caso a las líneas que empiezan por `#`. `#include <stdio.h>` se cambia por el archivo `stdio.h` entero, y lo que trae él. El Hola, mundo de 6 líneas se convierte en 827 con GCC 15.2 y la biblioteca de C de Ubuntu 24.04 (glibc 2.39). Entre ellas está la declaración que faltaba en el apartado 4:

   ```text
   extern int printf (const char *__restrict __format, ...);
   ```

2. **Compilar** (`gcc -S`). Traduce el C a **ensamblador**, el código máquina escrito con palabras. Este es el `main` del Hola, mundo, sin las directivas (las líneas que empiezan por punto y no son instrucciones, salvo la del texto):

   ```text
   .LC0:
           .string "Hola, mundo"
   main:
           endbr64
           pushq   %rbp
           movq    %rsp, %rbp
           leaq    .LC0(%rip), %rax
           movq    %rax, %rdi
           call    puts@PLT
           movl    $0, %eax
           popq    %rbp
           ret
   ```

   Hay una sorpresa: no llama a `printf`, sino a `puts`, y el texto ya no lleva el `\n`. `puts` escribe un texto y un salto de línea, sin buscar `%` que cambiar. GCC sabe que `printf("Hola, mundo\n")` hace lo mismo y elige la función más sencilla, incluso con `-O0`. `movl $0, %eax` es el `return 0`: el valor que devuelve una función va en el registro `eax`. La primera instrucción, `endbr64`, es una marca de seguridad: le dice al procesador que aquí se puede entrar de un salto.

3. **Ensamblar** (`gcc -c`). Convierte el ensamblador en código máquina de verdad, un **archivo objeto** (`programa.o`). Todavía no se puede ejecutar: `puts` está sin resolver. El archivo objeto dice que la necesita, pero no dónde está.

4. **Enlazar.** Junta el archivo objeto con la biblioteca de C, donde está `puts`, y crea el ejecutable. En el capítulo 17 se ve cada etapa con calma.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Ponerlo en marcha | `gcc programa.c -o programa` y después `./programa` | `python3 programa.py` | `rustc programa.rs` y después `./programa` |
| Cuándo se traduce | Antes, entero | Mientras se ejecuta | Antes, entero |
| Escribir una línea | `printf("Hola, mundo\n");` | `print("Hola, mundo")` | `println!("Hola, mundo");` |
| `7 / 2` | 3 (dos enteros) | 3.5 | 3 (dos enteros) |
| `-7 / 2` | −3 | −3.5 (y `-7 // 2` da −4) | −3 |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. C y Rust traducen el programa entero antes de ejecutarlo y quitan los decimales de una división entera hacia el cero. Python la hace con decimales, y su división entera, `//`, va hacia abajo.
:::

## Conexiones

- La división entera y el tipo de los números son la misma historia que la del [capítulo 1 del libro de SQL](https://sql.antonychanes.com/capitulos/select): en PostgreSQL, `7 / 2` también da 3.
- El intérprete de Python que usa el [libro de Python](https://python.antonychanes.com) está escrito en C, y se compila con un compilador de C como GCC.

## La grieta

Los programas de este capítulo no tienen variables: la pila tiene un marco, pero está vacío. En cuanto un programa guarda un número, ese número tiene que estar en algún sitio de la memoria y ocupar algo. ¿Cuánto ocupa un entero? ¿Y un número con decimales? ¿Y qué pasa si el número no cabe? En el capítulo 2 cada valor se convierte en bytes, y los bytes se ven.

## Ejercicios

1. **Tu saludo.** Cambia el Hola, mundo para que escriba dos líneas: `Hola, soy` y tu nombre en la segunda. ¿Te hacen falta dos `printf`, o basta con uno?

2. **Sin salto de línea.** Quita el `\n` del Hola, mundo y ejecútalo en una terminal. ¿Dónde aparece lo siguiente que escribe la terminal?

3. **Divisiones.** ¿Qué escribe `printf("%d %d %f\n", 10 / 4, 10 % 4, 10 / 4.0);`? El operador `%` da el resto de la división entera. Predícelo antes de comprobarlo.

4. **Leer un error.** Este programa no compila. ¿Qué dirá GCC, y en qué línea?

   ```c
   #include <stdio.h>

   int main(void) {
       printf("Hola\n");
       return 0
   }
   ```

5. **Una mayúscula de más.** ¿Qué pasa si escribes `Printf` en lugar de `printf`? Lee el mensaje de GCC entero: ¿qué te propone?

6. **Un código de salida grande.** Cambia el `return 3` del apartado 5 por `return 300`. ¿Qué enseña `echo $?`?

::::{div}
:class: afondo
7. **Lo que trae un `#include`.** Ejecuta `gcc -E programa.c | wc -l` con el Hola, mundo. ¿Cuántas líneas salen en tu ordenador? ¿Por qué pueden no ser 827?

8. **¿`puts` o `printf`?** Con `gcc -S programa.c -o -`, mira a qué función llama el ensamblador en estos tres casos: `printf("Hola\n")`, `printf("Hola")` y `printf("%d\n", 5)`. ¿Por qué solo en el primero cambia de función?
::::

## Solucionario

1. Basta con uno: `printf("Hola, soy\nTony\n");`. Cada `\n` es un salto de línea, esté donde esté. Con dos `printf` sale lo mismo.
2. El programa escribe `Hola, mundo` sin terminar la línea, y lo siguiente que escribe la terminal (el indicador, como `$`) aparece pegado detrás, en la misma línea.
3. `2 2 2.500000`. `10 / 4` es una división entre enteros y da 2; el resto, `10 % 4`, también es 2; `10 / 4.0` lleva decimales y da 2.5, que `%f` escribe con seis decimales.
4. `programa.c:5:13: error: expected ';' before '}' token`. Falta el punto y coma de `return 0`, en la línea 5. GCC se da cuenta al llegar a la llave de la línea 6, y por eso dice «antes de `}`».
5. Es un error: `implicit declaration of function 'Printf'; did you mean 'printf'?`. Para C, `Printf` y `printf` son nombres distintos, y nadie ha declarado `Printf`. GCC busca un nombre parecido que sí conoce y lo propone.
6. `44`. En Linux, el código de salida es un número de 0 a 255: del valor que devuelve `main` solo llega el resto de dividirlo entre 256, y 300 − 256 = 44. Por eso los programas usan códigos pequeños.

::::{div}
:class: afondo
7. Con GCC 15.2 y glibc 2.39 (Ubuntu 24.04) salen 827 líneas. Con otra versión de la biblioteca de C, o en un Mac, `stdio.h` es otro archivo, y trae otras declaraciones.
8. El primero llama a `puts`; los otros dos, a `printf`. `puts` siempre añade un salto de línea al final, así que solo puede sustituir a un `printf` cuyo texto acaba en `\n` y no tiene nada que cambiar. `printf("Hola")` no termina la línea, y `printf("%d\n", 5)` tiene un `%d`.
::::
