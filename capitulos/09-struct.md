---
title: struct, union y cómo se colocan
subtitle: Datos distintos en una sola variable
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

En la secretaría de un instituto, cada alumno tiene una ficha de cartulina. Arriba, el nombre; debajo, la edad; al final, la nota media. Son datos de clases distintas, un texto y dos números, pero van juntos: se archivan, se prestan y se copian como una sola cosa.

Y todas las fichas son iguales. La casilla de la nota está siempre a la misma altura, así que quien busca notas no lee los nombres: va directo a ese sitio de cada ficha.

## La pregunta

Un array junta muchos datos, pero todos del mismo tipo. ¿Cómo se guarda en una sola variable un nombre, una edad y una nota? ¿Y dónde queda cada uno dentro de esa variable?

## La idea

Un **`struct`** es un tipo hecho a medida: una lista de **campos**, cada uno con su nombre y su tipo.

```c
struct alumno {
    char nombre[12];
    int edad;
    double nota;
};
```

Esto no crea ninguna variable: describe la ficha. `struct alumno a;` crea una, y `a.nota` es su campo `nota`. El punto es el operador que entra en la ficha.

En la memoria, los campos van en el orden en que se escriben, uno detrás de otro. Cada uno empieza a una distancia fija del principio, su **desplazamiento**, igual en todas las fichas del mismo tipo. Como la casilla de la nota en la cartulina.

## Construcción

### 1 · Una ficha con tres casillas

:::{tip} Predice
`nombre` ocupa 12 bytes, `edad` 4 y `nota` 8. ¿Cuánto mide `a` entera?
:::

```c
#include <stdio.h>

struct alumno {
    char nombre[12];
    int edad;
    double nota;
};

int main(void) {
    struct alumno a = {"Ana", 17, 8.5};
    a.nota = 9.25;
    printf("%s, %d años: %.2f\n", a.nombre, a.edad, a.nota);
    printf("%zu bytes\n", sizeof(a));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/09-struct-1.json","config":{"etiqueta":"struct","idea":"Un struct junta campos de tipos distintos en una sola variable. Cada campo está a una distancia fija del principio: su desplazamiento.","titulo":"Una ficha en la memoria"}}
```

Mira `a` en el visualizador. Debajo de su nombre salen sus campos, cada uno con su desplazamiento: `nombre` en `+0`, `edad` en `+12` y `nota` en `+16`. Un campo empieza donde acaba el anterior, y la ficha mide 24 bytes, la suma de los tres.

La línea 10 da valor a los tres campos de una vez, en orden, entre llaves. Los bytes de `nombre` que sobran después de `Ana` y de su cero se quedan a 0, como en el capítulo 8.

La línea 11 cambia solo un campo. En el visualizador, `a.nota` se ilumina y los otros dos no se mueven.

### 2 · Pasar una ficha a una función

Una ficha se puede pasar a una función como cualquier otro valor. La pregunta es qué recibe la función: la ficha o una copia.

:::{tip} Predice
Las dos funciones suben la nota un punto. ¿Qué escriben las líneas 20 y 22?
:::

```c
#include <stdio.h>

struct alumno {
    char nombre[12];
    int edad;
    double nota;
};

void sube_copia(struct alumno a) {
    a.nota = a.nota + 1;
}

void sube(struct alumno *p) {
    p->nota = p->nota + 1;
}

int main(void) {
    struct alumno ana = {"Ana", 17, 8.5};
    sube_copia(ana);
    printf("%.2f\n", ana.nota);
    sube(&ana);
    printf("%.2f\n", ana.nota);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/09-struct-2.json","config":{"etiqueta":"copia o puntero","idea":"Un struct pasa a una función como cualquier valor: copiado entero. Para cambiar el original, la función necesita su dirección, y entra en los campos con la flecha ->.","titulo":"La ficha o su copia"}}
```

`sube_copia` recibe una ficha propia: C copia los 24 bytes de `ana` en `a`, dentro del marco de la función. La línea 10 sube la nota de esa copia, 9.5, y al volver la copia desaparece con su marco. La línea 20 escribe `8.50`.

`sube` recibe la dirección de `ana`. Su flecha apunta a `ana`, en el marco de `main`. Para llegar a un campo a través de un puntero se escribe `p->nota`, que es una forma corta de `(*p).nota`: ve a la ficha que señala `p` y entra en su `nota`. Ahora la que cambia es la de `ana`, y la línea 22 escribe `9.50`.

Con fichas grandes, la dirección tiene otra ventaja: copia 8 bytes, mida lo que mida la ficha. Por eso casi todas las funciones que trabajan con un `struct` reciben un puntero. Si solo lo van a leer, `const struct alumno *p` lo promete, como el `const char *` del capítulo 8.

### 3 · Huecos entre los campos

En la ficha de Ana, los tamaños sumaban justo lo que medía. No siempre es así.

:::{tip} Predice
Los dos tipos tienen los mismos tres campos: dos `char` y un `double`, 10 bytes en total. ¿Qué escribe la línea 18?
:::

```c
#include <stdio.h>

struct desordenada {
    char inicial;
    double nota;
    char grupo;
};

struct ordenada {
    double nota;
    char inicial;
    char grupo;
};

int main(void) {
    struct desordenada d = {'A', 8.5, 'B'};
    struct ordenada o = {8.5, 'A', 'B'};
    printf("%zu %zu\n", sizeof(d), sizeof(o));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/09-struct-3.json","config":{"etiqueta":"relleno","idea":"Cada campo empieza en una dirección múltiplo de lo que pide su tipo. Si no le toca, el compilador deja bytes de relleno, que no son de nadie.","titulo":"Los mismos campos, otro tamaño"}}
```

Escribe `24 16`. Ninguno de los dos mide 10.

La razón es la **alineación**. En x86-64, las reglas que comparten el compilador y el sistema, el **ABI**, piden que cada tipo empiece en una dirección múltiplo de lo que mide: un `int`, en un múltiplo de 4; un `double`, en un múltiplo de 8. Un `char` puede ir en cualquier sitio. Así un `double` nunca queda partido entre dos trozos de memoria que el procesador lee por separado, y hay procesadores que ni siquiera saben leer un dato mal colocado.

Mira `d` en el visualizador. `inicial` está en `+0`. `nota` no puede ir en `+1`, que no es múltiplo de 8: va en `+8`, y el compilador deja 7 bytes de **relleno** en medio. Después de `grupo`, en `+16`, hay otros 7. Esos 14 bytes no son de ningún campo: lo que haya en ellos son restos, y el programa no los usa.

¿Por qué el relleno del final? Porque en un array de fichas, la segunda empieza justo donde acaba la primera, y su `nota` también tiene que caer en un múltiplo de 8. Por eso un `struct` mide siempre un múltiplo de la alineación de su campo más exigente: 24, no 17.

En `o`, la `nota` va primero, en `+0`, y los dos `char` caben seguidos detrás, en `+8` y `+9`. Solo quedan los 6 bytes de relleno del final: 16 en total. La regla práctica es escribir los campos de mayor a menor. En un array de un millón de fichas, son 8 millones de bytes menos.

### 4 · Un nombre corto y una fila de fichas

Escribir `struct alumno` cada vez es largo. **`typedef`** le da otro nombre a un tipo:

```c
typedef struct {
    char nombre[8];
    double nota;
} Alumno;
```

Ahora `Alumno` es un tipo, como `int`. Y un array de `Alumno` es una fila de fichas, cada una de 16 bytes, una detrás de otra.

:::{tip} Predice
¿A qué ficha apunta `mejor` al acabar el bucle?
:::

```c
#include <stdio.h>

typedef struct {
    char nombre[8];
    double nota;
} Alumno;

int main(void) {
    Alumno clase[3] = {{"Ana", 8.5}, {"Biel", 6.75}, {"Carla", 9.25}};
    const Alumno *mejor = &clase[0];
    for (int i = 1; i < 3; i++)
        if (clase[i].nota > mejor->nota)
            mejor = &clase[i];
    printf("%s: %.2f\n", mejor->nombre, mejor->nota);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/09-struct-4.json","config":{"etiqueta":"typedef","idea":"Un array de structs es una fila de fichas iguales, seguidas en la memoria. Un puntero puede señalar una de ellas y moverse a otra.","titulo":"Buscar la mejor nota"}}
```

`clase` ocupa 48 bytes: tres fichas de 16, en `clase[0]`, `clase[1]` y `clase[2]`. `clase[i].nota` es la nota de la ficha `i`: primero el índice, después el campo.

`mejor` no copia ninguna ficha: guarda la dirección de una. Empieza en `clase[0]`. En la primera vuelta, 6.75 no supera a 8.5, y la flecha no se mueve; en la segunda, 9.25 sí, y la línea 13 la lleva a `clase[2]`. La línea 14 escribe `Carla: 9.25`.

### 5 · Dos fichas iguales

Se puede copiar una ficha entera con `=`. ¿Se pueden comparar con `==`?

:::{tip} Predice
`a` y `b` tienen los mismos campos con los mismos valores. ¿Escribe `iguales`?
:::

```c
#include <stdio.h>

struct punto {
    int x;
    int y;
};

int main(void) {
    struct punto a = {1, 2};
    struct punto b = {1, 2};
    if (a == b)
        printf("iguales\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/09-struct-5.json","config":{"etiqueta":"==","idea":"C copia un struct entero, pero no sabe compararlo: hay que comparar campo a campo.","titulo":"Sin comparación"}}
```

No llega a ejecutarse. GCC para en la línea 11: `invalid operands to binary ==`, los operandos de `==` no valen, porque son dos `struct punto`. C no compara fichas.

Hay que decirle qué quiere decir «iguales», campo a campo: `a.x == b.x && a.y == b.y`. Con muchos campos, se escribe una función que lo haga.

Comparar los bytes de las dos fichas, con `memcmp`, parece un atajo. No lo es: dos fichas con los mismos campos pueden tener restos distintos en el relleno. El ejercicio 8 lo comprueba.

::::{div}
:class: afondo
### 6 · Los mismos bytes, dos lecturas

En un `struct`, cada campo tiene su sitio. En una **`union`**, todos los campos empiezan en `+0`: comparten los mismos bytes, y la unión mide lo que su campo más grande (más el relleno, si hace falta para alinearla). Sirve para guardar una cosa u otra, nunca las dos a la vez. Y sirve para algo más curioso: escribir un dato como un tipo y leer sus bytes como otro.

:::{tip} Predice
`n.f` y `n.u` son los mismos 4 bytes. ¿Qué entero sale al leer como `uint32_t` el `float` 1? ¿Y qué `float` queda al sumarle 1 a ese entero?
:::

```c
#include <stdio.h>
#include <stdint.h>

union numero {
    float f;
    uint32_t u;
};

int main(void) {
    union numero n;
    n.f = 1.0f;
    printf("%u\n", n.u);
    n.u = n.u + 1;
    printf("%.9g\n", n.f);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/09-struct-6.json","config":{"etiqueta":"union","idea":"En una union todos los campos empiezan en +0 y comparten los bytes. Escribir en uno cambia lo que se lee en todos.","titulo":"Un float leído como entero"}}
```

El `float` 1 se guarda con los bytes `00 00 80 3f`. Leídos como entero sin signo, en *little-endian*, son `0x3f800000`: 1 065 353 216. Es el `float` del capítulo 2 por dentro: 1 bit de signo, 8 de exponente y 23 de cifras binarias.

La línea 13 suma 1 al entero, es decir, a la última de esas 23 cifras. El `float` pasa al siguiente número que se puede guardar después del 1. `printf` lo escribe con 9 cifras, 1.00000012, y el visualizador dice cuál es exactamente: 1.00000011920928955078125, que es 1 + 2⁻²³. Entre los dos no cabe ningún otro `float`.

`uint32_t`, de `<stdint.h>`, es un entero sin signo de 32 bits exactos, mida lo que mida un `int` en cada máquina. En C, leer de una unión un campo distinto del último que se escribió está permitido: se leen los mismos bytes con el otro tipo. En C++, no.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Juntar datos | `struct alumno { … };` | `@dataclass class Alumno: …` | `struct Alumno { … }` |
| Copiar en otra variable | `b = a;` copia todos los bytes | `b = a` no copia: los dos nombres son el mismo objeto | `let b = a;` mueve la ficha, y `a` ya no se puede usar |
| Comparar con `==` | No compila | Compara campo a campo | Compara campo a campo, si se pide con `#[derive(PartialEq)]` |
| Orden en la memoria | El del código, con relleno | No se ve | El que elija el compilador; `#[repr(C)]` pide el de C |
| `{char, double, char}` | 24 bytes | — | 16 bytes; 24 con `#[repr(C)]` |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. Rust coloca los campos donde menos relleno dejan, salvo que se le pida el orden de C, que hace falta para compartir datos con un programa en C.
:::

## Conexiones

- Una fila de una tabla es una ficha: columnas con nombre y tipo. Es el `CREATE TABLE` del [capítulo 5 del libro de SQL](https://sql.antonychanes.com/capitulos/cambiar).
- El capítulo 11 encadena fichas: un `struct` que guarda, además de sus datos, la dirección de la siguiente. Es una lista enlazada.

## La grieta

Todas las fichas de este capítulo viven en la pila, y su número se decide al escribir el programa: `Alumno clase[3]`. ¿Y si cuántos alumnos hay lo dice el usuario al ejecutar? ¿Y si la lista crece mientras el programa trabaja? Hace falta memoria que se pide y se devuelve cuando el programa quiere. Es el capítulo 10: `malloc`, `realloc` y `free`.

## Ejercicios

1. **Contar bytes.** ¿Cuánto mide `struct { char a; int b; char c; }`? ¿Y si pones los dos `char` seguidos, antes del `int`?

2. **La distancia.** Define `struct punto { double x; double y; };` y escribe `double distancia(struct punto a, struct punto b)` con `sqrt`, de `<math.h>`. ¿Cuánto da entre (0, 0) y (3, 4)?

3. **Un año más.** Escribe `void cumple(struct alumno *p)`, que sume 1 a la edad. ¿Por qué no sirve `void cumple(struct alumno a)`?

4. **Un array dentro de una ficha.** `char a[4] = "Sol", b[4]; b = a;` no compila. Con `struct caja { char t[4]; };`, ¿compila `struct caja x = {"Sol"}, y; y = x;`? ¿Qué hay en `y.t`?

5. **Los días de la semana.** Un **`enum`** da nombre a una lista de enteros: `enum dia { LUNES, MARTES, MIERCOLES, JUEVES, VIERNES };`. ¿Cuánto vale `MIERCOLES`? ¿Y `sizeof(enum dia)`?

6. **El punto o la flecha.** En `void sube(struct alumno *p)`, alguien escribe `p.nota = p.nota + 1;`. ¿Qué dice GCC?

::::{div}
:class: afondo
7. **Desplazamientos.** `offsetof(tipo, campo)`, de `<stddef.h>`, da el desplazamiento de un campo. Escríbelo para los tres campos de `struct desordenada`. En un array `struct desordenada v[2]`, ¿en qué desplazamiento desde `v` empieza `v[1].nota`?

8. **Comparar bytes.** Llena dos `struct desordenada` con `memset`, una con ceros y otra con `0xff`, y dale después los mismos valores a sus tres campos. ¿Qué devuelve `memcmp(&d1, &d2, sizeof d1)`? ¿Por qué?
::::

## Solucionario

1. 12 bytes: `a` en `+0`, 3 de relleno, `b` en `+4`, `c` en `+8` y 3 de relleno al final, porque el tamaño tiene que ser múltiplo de 4. Con los dos `char` seguidos, 8: `a` en `+0`, `c` en `+1`, 2 de relleno y `b` en `+4`.
2. `double distancia(struct punto a, struct punto b) { double dx = a.x - b.x, dy = a.y - b.y; return sqrt(dx * dx + dy * dy); }` da 5. Hay que compilar con `-lm` al final, para enlazar la biblioteca matemática.
3. `void cumple(struct alumno *p) { p->edad = p->edad + 1; }`, y se llama con `cumple(&ana)`. Con `struct alumno a`, la función recibe una copia: la sube a ella, y la copia desaparece al volver.
4. Sí compila: un array no se puede asignar, pero un `struct` sí, y se copian todos sus bytes, array incluido. `y.t` es `"Sol"`. Del primero, GCC dice `assignment to expression with array type`.
5. `MIERCOLES` vale 2: los nombres se numeran desde 0. `sizeof(enum dia)` es 4, como un `int`. Se pueden fijar los valores: `enum dia { LUNES = 1, … }` empieza en 1.
6. `error: 'p' is a pointer; did you mean to use '->'?`. Lo da en los dos `p.nota` de la línea, y propone la flecha. Con un puntero, `p->nota`; con una ficha, `a.nota`.

::::{div}
:class: afondo
7. `offsetof` da 0, 8 y 16. `struct desordenada` mide 24, así que `v[1]` empieza en `+24` y su `nota`, en `+32`: también múltiplo de 8. Para eso sirve el relleno del final.
8. Un número distinto de 0: las fichas no son iguales byte a byte. Los campos coinciden, pero en los 14 bytes de relleno una tiene ceros y la otra `ff`, lo que dejó cada `memset`. Asignar un campo no toca el relleno. `memcmp` solo sirve para tipos sin relleno.
::::
