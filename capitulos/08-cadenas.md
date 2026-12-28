---
title: Cadenas
subtitle: Un cero al final
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

Un telegrama no tenía puntos: cada frase acababa con la palabra STOP. Quien lo leía no necesitaba saber de antemano cuántas palabras traía. Leía hasta encontrar un STOP, y ahí sabía que la frase se había acabado. El telegrama no llevaba la longitud escrita en ninguna parte: llevaba una marca al final.

## La pregunta

Un texto en C es un array de `char`, y el capítulo 7 enseñó que un array no sabe cuántos elementos tiene. Entonces, ¿cómo sabe `printf("%s", nombre)` dónde termina el nombre?

## La idea

En C, una **cadena** es una fila de `char` que termina en un byte que vale **cero**, el carácter `'\0'`. Es el STOP del telegrama. Nadie guarda la longitud: quien recorre la cadena avanza hasta encontrar el cero.

```c
char s[] = "Hola";
```

ocupa 5 bytes, no 4: `'H'`, `'o'`, `'l'`, `'a'` y el `'\0'`, que C añade solo al final de cada texto entre comillas dobles. La función `strlen`, de `<string.h>`, cuenta los caracteres antes del cero: 4.

## Construcción

### 1 · Un cero al final

:::{tip} Predice
¿Qué escribe la línea 8, después de poner un `'\0'` en `s[2]`?
:::

```c
#include <stdio.h>
#include <string.h>

int main(void) {
    char s[] = "Hola";
    printf("%s %zu %zu\n", s, sizeof(s), strlen(s));
    s[2] = '\0';
    printf("%s %zu %zu\n", s, sizeof(s), strlen(s));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/08-cadenas-1.json","config":{"etiqueta":"'\\0'","idea":"Una cadena es un array de char que acaba en un byte cero. Lo que hay después del primer cero no cuenta, aunque siga en la memoria.","titulo":"Cinco bytes para cuatro letras"}}
```

Abre el array en el visualizador: cinco bytes, `48 6f 6c 61 00`. Son los códigos de la H, la o, la l y la a, y un 0. `sizeof(s)` cuenta los cinco; `strlen(s)` cuenta los cuatro de antes del cero.

En la línea 7, `s[2] = '\0'` pone un cero en el sitio de la `l`. Ahora la cadena acaba ahí: `printf` escribe `Ho` y `strlen` da 2. Pero el array sigue midiendo 5 bytes, y la `a` sigue en `s[3]`. Nadie la va a leer, porque todos se paran en el primer cero.

Fíjate en las comillas. `'H'` es un carácter, un número. `"H"` es una cadena: dos bytes, la `H` y su cero.

### 2 · Contar hasta el cero

`strlen` no es magia: es un bucle que avanza hasta el cero. Se puede escribir con un puntero.

:::{tip} Predice
¿Por dónde va pasando la flecha de `p`? ¿Qué devuelve `p - s`?
:::

```c
#include <stdio.h>

int longitud(const char *s) {
    const char *p = s;
    while (*p != '\0')
        p++;
    return p - s;
}

int main(void) {
    char ciudad[] = "Vic";
    printf("%d\n", longitud(ciudad));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/08-cadenas-2.json","config":{"etiqueta":"strlen a mano","idea":"Recorrer una cadena es avanzar un puntero carácter a carácter hasta llegar al cero. La longitud es la distancia recorrida.","titulo":"Un puntero que busca el final"}}
```

`p` empieza en `ciudad[0]` y avanza una casilla en cada vuelta: `ciudad[1]`, `ciudad[2]`, `ciudad[3]`. En `ciudad[3]` está el cero, y el bucle para. La distancia entre `p` y el principio es 3: la longitud.

`const char *s` quiere decir que `longitud` promete no cambiar los caracteres: solo los lee. Si intentara escribir `*s = 'v'`, GCC no lo compilaría.

Esta es la razón de que `strlen` tarde más cuanto más larga es la cadena: tiene que recorrerla entera cada vez. En un bucle que llama a `strlen(s)` en cada vuelta, la cadena se recorre una y otra vez.

### 3 · Un texto que no se puede cambiar

Hay dos formas de tener `"Hola"` en una variable, y no son iguales.

:::{tip} Predice
Las dos variables parecen guardar `"Hola"`. ¿Qué pasa al cambiar la primera letra de cada una?
:::

```c
#include <stdio.h>

int main(void) {
    char s[] = "Hola";
    char *p = "Hola";
    s[0] = 'h';
    printf("%s\n", s);
    p[0] = 'h';
    printf("%s\n", p);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/08-cadenas-3.json","config":{"etiqueta":"literal","idea":"char s[] copia el texto en un array propio, en la pila. char *p apunta al texto original, que vive en una zona de la memoria que no se puede escribir.","titulo":"Copia o original"}}
```

`char s[] = "Hola"` crea un array de 5 bytes en la pila y **copia** el texto en él. Es de `main`, y se puede cambiar: `hola`.

`char *p = "Hola"` no copia nada: `p` es un puntero, 8 bytes, que apunta al texto original. Mira su flecha: no va a la pila, va a una zona de la memoria del programa que el sistema marca como **de solo lectura**, donde viven los textos escritos entre comillas. En la línea 8, el programa intenta escribir ahí, y el sistema lo para con `SIGSEGV`.

GCC no avisa con `-Wall -Wextra`. Por eso, cuando un puntero apunta a un texto entre comillas, se declara `const char *p`: entonces `p[0] = 'h'` ya no compila.

### 4 · Una cadena que no cabe

`strcpy(destino, origen)` copia una cadena en otra, cero incluido. No sabe cuánto mide el destino: copia hasta el cero del origen.

:::{tip} Predice
`corto` tiene sitio para 4 bytes, y `"Barcelona"` necesita 10. ¿Qué pasa?
:::

```c
#include <stdio.h>
#include <string.h>

int main(void) {
    char corto[4];
    strcpy(corto, "Barcelona");
    printf("%s\n", corto);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/08-cadenas-4.json","config":{"etiqueta":"desbordamiento","idea":"strcpy no conoce el tamaño del destino. Si el origen no cabe, escribe más allá del array, sobre lo que haya al lado.","titulo":"Barcelona en cuatro bytes"}}
```

GCC lo ve venir y avisa en ámbar: `writing 10 bytes into a region of size 4 overflows the destination`. Compila igualmente. Al ejecutar, `strcpy` escribe los 10 bytes: los 4 primeros en `corto`, `Barc`, y los otros 6 encima de lo que hubiera detrás. `printf` escribe `Barcelona` entero, porque busca el cero, y el cero está fuera del array. Y al salir de `main`, el canario del capítulo 7 está pisado: `stack smashing detected`.

Es el ***buffer overflow***, el desbordamiento de búfer. Con textos que escribe el usuario, quien controla los bytes de más controla qué se pisa. Durante décadas ha sido la forma más común de atacar un programa en C.

### 5 · Copiar sin pasarse

La forma segura es decirle a la función cuánto sitio hay. `snprintf` escribe con formato, como `printf`, pero en un array, y nunca más de los bytes que se le dan, cero incluido. Devuelve cuántos caracteres **habría** escrito si hubiera tenido sitio.

:::{tip} Predice
¿Qué queda en `buf`? ¿Cuánto vale `n`?
:::

```c
#include <stdio.h>

int main(void) {
    char buf[8];
    int n = snprintf(buf, sizeof(buf), "%s", "Barcelona");
    if (n >= (int) sizeof(buf))
        printf("Recortado: %s (hacían falta %d)\n", buf, n + 1);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/08-cadenas-5.json","config":{"etiqueta":"snprintf","idea":"Con el tamaño del destino, snprintf corta la cadena para que quepa, con su cero, y avisa devolviendo cuánto habría ocupado entera.","titulo":"Recortar en lugar de desbordar"}}
```

En `buf` caben 8 bytes: 7 letras, `Barcelo`, y el cero. `n` vale 9, la longitud de `"Barcelona"`, y así el programa sabe que la ha recortado y que necesitaba 10 bytes. Nada se ha escrito fuera de `buf`.

GCC también avisa aquí, `output truncated`, porque ve los dos tamaños al compilar. Esta vez el aviso solo informa: el recorte es justo lo que `snprintf` tiene que hacer, y el programa lo comprueba con el `if`.

`strncpy`, que tiene un nombre parecido, no es la versión segura de `strcpy`: si el origen no cabe, no pone el cero final. `snprintf` siempre lo pone.

::::{div}
:class: afondo
### 6 · Bytes que no son letras

Un `char` es un byte, y en un byte caben 256 valores. Las letras del español con tilde, la ñ y casi todo lo que no es inglés no caben en la tabla ASCII, que solo llega al 127. Hoy los textos se guardan en **UTF-8**: las letras ASCII ocupan 1 byte, como siempre, y el resto, entre 2 y 4.

:::{tip} Predice
`"año"` tiene tres letras. ¿Cuánto dan `strlen` y `sizeof`?
:::

```c
#include <stdio.h>
#include <string.h>

int main(void) {
    char s[] = "año";
    printf("%s %zu %zu\n", s, strlen(s), sizeof(s));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/08-cadenas-6.json","config":{"etiqueta":"UTF-8","idea":"En UTF-8, la ñ ocupa dos bytes. strlen cuenta bytes, no letras.","titulo":"Tres letras, cuatro bytes"}}
```

`strlen` da 4 y `sizeof`, 5. Los bytes son `61 c3 b1 6f 00`: la `a`, la `ñ` en dos bytes, `c3 b1`, la `o` y el cero. `strlen` cuenta bytes hasta el cero, no letras. Y como `char` tiene signo en x86-64, el visualizador enseña esos dos bytes como −61 y −79: los mismos bytes, leídos con signo, como en el capítulo 2.

Una curiosidad más. ¿Es `"Hola" == "Hola"`? GCC avisa de que el resultado `results in unspecified behavior`: `==` compara las direcciones de los dos textos, no sus letras. Con GCC, da 1, porque guarda una sola copia de cada texto repetido y las dos apuntan al mismo sitio. Otro compilador podría guardar dos copias. Para comparar las letras está `strcmp(a, b)`, que da 0 si son iguales.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Un texto | `char s[] = "Hola";`, un array con un cero al final | `s = "Hola"`, un objeto que guarda su longitud | `let s = "Hola";`, un trozo de texto que guarda su longitud |
| Longitud de `"año"` | `strlen`: 4, en bytes | `len("año")`: 3, en caracteres | `"año".len()`: 4, en bytes; `.chars().count()`: 3 |
| Cambiar una letra | Sí, si es un array propio | No: los textos no se cambian, se crea otro | Solo en un `String` propio |
| Copiar en un sitio pequeño | `strcpy` desborda; `snprintf` recorta | No hay sitio pequeño: se crea un texto nuevo, del tamaño que haga falta | No hay sitio pequeño: un `String` crece solo |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. Python y Rust guardan la longitud junto al texto, en lugar de una marca al final: no hay que recorrer nada para saberla, y no hay cero que se pueda perder.
:::

## Conexiones

- Las expresiones regulares y las funciones de texto del [capítulo 14 del libro de SQL](https://sql.antonychanes.com/capitulos/texto) cuentan caracteres, no bytes: `length('año')` da 3 en PostgreSQL.
- Leer un archivo de texto línea a línea, con cadenas que llegan de fuera, es el capítulo 16. Y el primer proyecto cuenta las palabras de un libro entero.

## La grieta

Todo lo que hemos guardado son números sueltos, o filas de números del mismo tipo. Pero una ficha de alumno tiene un nombre (una cadena), una edad (un entero) y una nota media (un `double`). ¿Se pueden juntar datos de tipos distintos en una sola variable? ¿Y cómo se colocan en la memoria, uno detrás de otro? Es el capítulo 9: `struct`.

## Ejercicios

1. **Bytes y letras.** ¿Cuánto dan `sizeof` y `strlen` de `char t[10] = "Sol";`?

2. **Contar vocales.** Escribe `int vocales(const char *s)`, que cuente las vocales minúsculas sin tilde de una cadena. Pruébala con `"murcielago"`.

3. **Mayúsculas.** Escribe `void mayusculas(char *s)`, que cambie cada letra minúscula (de la `a` a la `z`) por su mayúscula. Pista: en ASCII, cada mayúscula está 32 posiciones antes que su minúscula. Úsala con un array, no con un literal: ¿por qué?

4. **Comparar.** ¿Qué devuelve `strcmp("abc", "abd")`: un número negativo, cero o positivo? ¿Y `strcmp("Zeta", "alfa")`?

5. **Juntar dos textos.** Con `snprintf`, construye en un `char saludo[32]` el texto `Hola, Tony` a partir de `"Hola"` y de un `const char *nombre = "Tony"`.

6. **Un cero de menos.** ¿Qué tiene de raro `char s[4] = "Hola";`? ¿Compila? ¿Qué hay en `s[3]`?

::::{div}
:class: afondo
7. **Letras en UTF-8.** Escribe una función que cuente las **letras** de una cadena UTF-8, no los bytes. Pista: en UTF-8, los bytes que continúan una letra empiezan por los bits `10`, es decir, `(c & 0xC0) == 0x80`. ¿Cuántas letras tiene `"año"`? ¿Y `"Mañana, café"`?

8. **¿Un solo `"Hola"`?** Compila un programa con `const char *a = "Hola";` y `const char *b = "Hola";`, y escribe `a == b` y `strcmp(a, b) == 0`. ¿Qué da cada uno, y por qué el primero no es fiable?
::::

## Solucionario

1. `sizeof(t)` es 10, lo que mide el array, y `strlen(t)` es 3. Los 6 bytes que sobran después de `Sol` y su cero se rellenan también con ceros.
2. `int vocales(const char *s) { int n = 0; for (; *s != '\0'; s++) if (*s == 'a' || *s == 'e' || *s == 'i' || *s == 'o' || *s == 'u') n++; return n; }`. `"murcielago"` tiene 5.
3. `void mayusculas(char *s) { for (; *s != '\0'; s++) if (*s >= 'a' && *s <= 'z') *s -= 32; }`. Con `char t[] = "hola";` deja `HOLA`. Con un literal, `mayusculas("hola")`, el programa se para con `SIGSEGV`: un literal está en memoria de solo lectura.
4. Negativo: `strcmp` compara letra a letra por su código, y en la tercera, `'c'` (99) va antes que `'d'` (100). `strcmp("Zeta", "alfa")` también es negativo: `'Z'` es el 90 y `'a'` el 97. Para `strcmp`, todas las mayúsculas van antes que todas las minúsculas.
5. `snprintf(saludo, sizeof(saludo), "%s, %s", "Hola", nombre);` deja `Hola, Tony` en `saludo`.
6. Compila: en C, si el array mide justo las letras, se copian las letras y se deja fuera el cero. Pero GCC 15 avisa con `-Wextra`: `initializer-string for array of 'char' truncates NUL terminator`. `s[3]` es la `a`, y `s` no es una cadena: `strlen(s)` seguiría leyendo más allá del array. En C++, la misma línea es un error.

::::{div}
:class: afondo
7. `int letras(const char *s) { int n = 0; for (; *s != '\0'; s++) if ((*s & 0xC0) != 0x80) n++; return n; }` cuenta los bytes que **empiezan** una letra. `"año"` tiene 3 letras (4 bytes) y `"Mañana, café"`, 12 (14 bytes).
8. Con GCC 15, `a == b` da 1 y `strcmp(a, b) == 0` también. El primero compara direcciones, y da 1 solo porque GCC ha guardado una única copia de `"Hola"`. El estándar no lo exige: con otro compilador, u otras opciones, podría dar 0. El segundo compara letras, y siempre da 1.
::::
