---
title: Funciones y la pila
subtitle: Un marco por cada llamada
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

Una receta de lasaña dice, en el paso 4: «prepara una bechamel (ver página 12)». Pones el dedo en la página de la lasaña, vas a la 12, haces la bechamel y vuelves a donde tenías el dedo. Si la página 12 dijera «haz un roux (ver página 30)», pondrías otro dedo, y al terminar el roux volverías a la bechamel, y después a la lasaña. Los dedos se apilan, y se quitan en el orden contrario al que se pusieron.

La bechamel se escribe una vez, en la página 12, y sirve para la lasaña, para las croquetas y para la coliflor gratinada.

## La pregunta

¿Cómo se escribe un trozo de programa una vez y se usa muchas veces, con datos distintos? ¿Y cómo sabe el programa, al terminarlo, a qué sitio tiene que volver?

## La idea

Una **función** es un trozo de código con nombre. Recibe unos datos, los **parámetros**, y devuelve un resultado con `return`.

```c
double media(double a, double b, double c) {
    return (a + b + c) / 3;
}
```

La primera línea dice el tipo que devuelve, `double`, el nombre, `media`, y los parámetros con sus tipos. Para usarla se la **llama**: `media(7, 8, 8)`.

Cada llamada crea un **marco** nuevo en la pila, encima de los que ya hay. En él viven sus parámetros y sus variables, con sus propias direcciones. Cuando la función termina, su marco desaparece, y el programa vuelve justo al punto desde donde se la llamó. La pila es la de los dedos de la receta: el último marco que se pone es el primero que se quita.

## Construcción

### 1 · Una función

:::{tip} Predice
Cuando el programa esté dentro de `media`, ¿cuántos marcos habrá en la pila? ¿Dónde estarán `a`, `b` y `c`?
:::

```c
#include <stdio.h>

double media(double a, double b, double c) {
    return (a + b + c) / 3;
}

int main(void) {
    double m = media(7, 8, 8);
    printf("%.2f\n", m);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/05-funciones-1.json","config":{"etiqueta":"llamada y return","idea":"Llamar a una función pone su marco encima de la pila, con sus parámetros. Su return le da el resultado a quien la llamó, y el marco desaparece.","titulo":"La media, como función"}}
```

El programa empieza por `main`, aunque `media` esté escrita antes. En la línea 8, la llamada pone encima un marco nuevo, el de `media`, con `a`, `b` y `c` ya llenos: 7, 8 y 8, convertidos en `double` porque así están declarados los parámetros. El marco de `main` sigue debajo, en gris, esperando en la línea 8.

El `return` calcula 7.666… y el marco de `media` desaparece. La flecha vuelve a la línea 8, que termina de hacer lo que estaba haciendo: guardar ese valor en `m`.

### 2 · Se pasa una copia

:::{tip} Predice
`duplica` multiplica su parámetro por 2. ¿Cuánto vale `n` después de llamarla?
:::

```c
#include <stdio.h>

void duplica(int x) {
    x = x * 2;
}

int main(void) {
    int n = 5;
    duplica(n);
    printf("%d\n", n);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/05-funciones-2.json","config":{"etiqueta":"paso por valor","idea":"Un parámetro es una variable nueva, en el marco de la función, que empieza con una copia del valor. Cambiarla no cambia la original.","titulo":"Una copia"}}
```

Sigue valiendo 5. Mira las direcciones: `x` no está donde está `n`. Al llamar a `duplica(n)`, C copia el **valor** de `n`, un 5, en una variable nueva, `x`, en el marco de `duplica`. `x` pasa a valer 10, pero es otra caja. Cuando `duplica` termina, su marco desaparece con su 10 dentro.

`void` quiere decir que la función no devuelve nada. Hace algo, o al menos lo intenta, y vuelve.

En C, los parámetros **siempre** se pasan así, por valor. Para que una función cambie una variable de quien la llama, hay que pasarle otra cosa: la dirección de la variable. Es el capítulo 6.

### 3 · Funciones que llaman a funciones

Una función puede llamar a otra, y la pila crece un marco más.

:::{tip} Predice
¿Cuántos marcos llega a tener la pila, como mucho?
:::

```c
#include <stdio.h>

int maximo(int a, int b) {
    if (a > b)
        return a;
    return b;
}

int maximo3(int a, int b, int c) {
    return maximo(maximo(a, b), c);
}

int main(void) {
    int m = maximo3(4, 9, 6);
    printf("%d\n", m);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/05-funciones-3.json","config":{"etiqueta":"varios marcos","idea":"Cada llamada apila su marco sobre el de quien la llama. Dos funciones pueden tener variables con el mismo nombre: cada una vive en su marco.","titulo":"El mayor de tres"}}
```

Tres: `main`, `maximo3` y `maximo`. `maximo` se llama dos veces, una para `maximo(4, 9)` y otra para `maximo(9, 6)`, y cada vez tiene un marco nuevo. Mira las direcciones: el segundo marco ocupa exactamente el sitio del primero. Cuando una función termina, su trozo de pila queda libre, y la siguiente llamada lo vuelve a usar.

Fíjate en los nombres. `maximo3` tiene una `a` y `maximo` tiene otra `a`, cada una en su marco y con su dirección. No se mezclan: una variable solo existe dentro de su función. Por eso se pueden elegir los nombres de los parámetros sin mirar qué nombres hay en el resto del programa.

Y un `return` sale de la función en ese mismo momento. En `maximo(4, 9)`, como 4 no es mayor que 9, la flecha salta el primer `return` y llega al segundo.

### 4 · Antes de usarla, declárala

GCC lee el archivo de arriba abajo. Si `main` llama a una función que está escrita más abajo, al llegar a la llamada todavía no sabe nada de ella.

```c
#include <stdio.h>

int main(void) {
    printf("%d\n", cuadrado(7));
    return 0;
}

int cuadrado(int x) {
    return x * x;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/05-funciones-4.json","config":{"etiqueta":"prototipo","idea":"Para llamar a una función, GCC tiene que haberla visto antes, o al menos su prototipo.","titulo":"Una función que llega tarde"}}
```

Es el mismo error del capítulo 1 con `printf`: `implicit declaration of function 'cuadrado'`. Hay dos arreglos. Uno es escribir `cuadrado` antes de `main`. El otro es poner arriba su **prototipo**, la primera línea de la función con un punto y coma:

```c
int cuadrado(int x);
```

Con el prototipo, GCC ya sabe lo que necesita para la llamada: qué recibe y qué devuelve. El cuerpo puede venir después, o en otro archivo. Es lo que hace `#include <stdio.h>`: trae los prototipos de `printf` y de sus compañeras.

### 5 · Una función que se llama a sí misma

El factorial de 4 es 4 · 3 · 2 · 1 = 24. Y también es 4 · 3!, y 3! es 3 · 2!, y así hasta 1! = 1. Una función puede seguir esa definición al pie de la letra: llamarse a sí misma con un número menor, hasta llegar a un caso que se resuelve sin llamar a nadie. Es la **recursión**.

:::{tip} Predice
¿Cuántos marcos de `factorial` llega a haber en la pila a la vez? ¿Y en qué orden desaparecen?
:::

```c
#include <stdio.h>

int factorial(int n) {
    if (n <= 1)
        return 1;
    return n * factorial(n - 1);
}

int main(void) {
    printf("%d\n", factorial(4));
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/05-funciones-5.json","config":{"etiqueta":"recursión","idea":"Cada llamada a factorial tiene su propio marco y su propia n. Los marcos se apilan hasta el caso base, y después se deshacen de arriba abajo.","titulo":"El factorial de 4"}}
```

Cuatro marcos de `factorial` a la vez, cada uno con su `n`: 4, 3, 2 y 1. El de `n` = 1 es el **caso base**: devuelve 1 sin llamar a nadie. Entonces la pila empieza a deshacerse desde arriba. El marco de `n` = 2 recibe el 1 y devuelve 2; el de `n` = 3 recibe el 2 y devuelve 6; el de `n` = 4 recibe el 6 y devuelve 24.

Cada marco espera en la línea 6, a medio hacer su multiplicación, a que el de encima le devuelva su parte. Sin la pila, la recursión no podría funcionar: cada llamada necesita su propia `n` y su propio sitio donde volver.

::::{div}
:class: afondo
### 6 · La pila por dentro

Mira las direcciones de las cuatro `n` en el apartado 5. Cada marco nuevo está **más abajo** que el anterior, siempre 32 bytes más abajo. En x86-64, la pila crece hacia las direcciones pequeñas: empieza cerca del final de la zona de memoria del programa y baja con cada llamada.

En cada marco hay más cosas de las que enseña el visualizador. Al llamar a una función, el procesador guarda en la pila la **dirección de vuelta**: la instrucción de quien llama por la que hay que seguir. Con `-O0`, GCC guarda también el principio del marco anterior, para encontrar sus variables, y reserva sitio para las variables propias, redondeando el tamaño para que el marco quede alineado. Esos 32 bytes son el tamaño de cada marco de `factorial`, con su dirección de vuelta incluida.

¿Y si una recursión no llega nunca a su caso base?

```c
int sin_final(int n) {
    return sin_final(n + 1) + 1;
}
```

Cada llamada apila un marco más, y la pila no es infinita. En Linux, el tamaño máximo lo dice `ulimit -s`, en kilobytes: casi siempre 8192, es decir, 8 MB. No es fijo: en los servidores de GitHub donde se comprueba este libro es el doble. Cuando se acaba, el siguiente marco cae en memoria que no es de la pila, y el programa se para con la señal `SIGSEGV`: un **desbordamiento de pila**, el *stack overflow* que da nombre a la web de preguntas de programación. GCC lo ve venir y avisa al compilar: `infinite recursion detected`.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Definir | `int cuadrado(int x) { return x * x; }` | `def cuadrado(x): return x * x` | `fn cuadrado(x: i32) -> i32 { x * x }` |
| Los tipos | Obligatorios | Opcionales, y no se comprueban al ejecutar | Obligatorios |
| ¿Usarla antes de escribirla? | Solo con un prototipo | Sí, si ya existe cuando se llama | Sí, sin prototipos |
| Recursión sin final | `SIGSEGV`: la pila se acaba | `RecursionError` hacia las 1000 llamadas | El programa se para: `has overflowed its stack` |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. En Rust, el último valor de un bloque, sin punto y coma, es lo que devuelve la función. Python pone un tope a la recursión para que el error sea suyo, y no del sistema.
:::

## Conexiones

- La pila de marcos es la misma que la de los otros libros de la colección: en el [libro de Python](https://python.antonychanes.com), cada llamada también tiene su marco. Lo que C enseña además son las direcciones.
- La recursión vuelve en el capítulo 13 con los árboles binarios, donde es la forma natural de recorrerlos.

## La grieta

`duplica` no podía cambiar `n`, porque recibía una copia. Pero una función que ordena una lista o que rellena una ficha tiene que cambiar las cosas de quien la llama. Si cada variable tiene una dirección, y esa dirección es un número, ¿se puede pasar la dirección en lugar del valor? ¿Y qué puede hacer una función con la dirección de una variable que no es suya? Es la idea central de C: los punteros. Capítulo 6.

## Ejercicios

1. **El cubo.** Escribe `int cubo(int x)` y úsala para escribir el cubo de 3.

2. **Otra copia.** ¿Qué escribe este programa?

   ```c
   #include <stdio.h>

   void cambia(int a) {
       a = 10;
   }

   int main(void) {
       int a = 1;
       cambia(a);
       printf("%d\n", a);
       return 0;
   }
   ```

3. **Par.** Escribe `bool es_par(int n)` y comprueba qué devuelve con 7 y con −4.

4. **El signo.** Escribe `int signo(int n)`, que devuelva −1 si `n` es negativo, 0 si es 0 y 1 si es positivo. Usa varios `return`.

5. **Sumar con recursión.** `suma(n)` es `n + suma(n - 1)`, y `suma(0)` es 0. Escríbela y calcula `suma(100)`. ¿Cuántos marcos de `suma` hay en la pila a la vez para `suma(3)`?

6. **Potencias.** Escribe `int potencia(int base, int exponente)` con recursión: b⁰ = 1 y bᵉ = b · bᵉ⁻¹. ¿Cuánto da `potencia(2, 10)`?

::::{div}
:class: afondo
7. **Fibonacci.** `fib(n)` es `fib(n - 1) + fib(n - 2)`, con `fib(0) = 0` y `fib(1) = 1`. Escríbela con recursión. ¿Cuánto da `fib(20)`? ¿Cuántas veces se llama a `fib` para calcularlo? Cuéntalo con una variable que cuente las llamadas.

8. **Sin caso base.** ¿Qué pasa al ejecutar `sin_final(0)`, la del apartado 6? ¿Qué dice GCC al compilarla?
::::

## Solucionario

1. `int cubo(int x) { return x * x * x; }` y `printf("%d\n", cubo(3));` escribe `27`.
2. `1`. La `a` de `cambia` es otra variable, en otro marco, que empieza con una copia del 1. Que se llamen igual no las une. GCC lo ve y avisa: `parameter 'a' set but not used`, un parámetro al que se le da un valor que nadie va a leer.
3. `bool es_par(int n) { return n % 2 == 0; }`. Con 7 devuelve `false` (0) y con −4, `true` (1): −4 % 2 es 0.
4. `int signo(int n) { if (n < 0) return -1; if (n == 0) return 0; return 1; }`. Cada `return` sale de la función en ese momento, así que no hace falta ningún `else`.
5. `int suma(int n) { if (n == 0) return 0; return n + suma(n - 1); }`. `suma(100)` da 5050. Para `suma(3)` hay cuatro marcos de `suma` a la vez, con `n` valiendo 3, 2, 1 y 0, además del de `main`.
6. `int potencia(int b, int e) { if (e == 0) return 1; return b * potencia(b, e - 1); }`. `potencia(2, 10)` da 1024.

::::{div}
:class: afondo
7. `fib(20)` da 6765, y hacen falta 21 891 llamadas. Cada llamada hace otras dos, y las mismas cuentas se repiten una y otra vez: `fib(18)` se calcula dos veces, `fib(17)` tres… Para esto, un bucle o guardar lo ya calculado va muchísimo más rápido.
8. Al compilar, GCC avisa: `infinite recursion detected`. Al ejecutar, la pila crece hasta agotar su tamaño máximo (8 MB casi siempre) y el programa se para con `SIGSEGV`; en la terminal, `Segmentation fault (core dumped)`.
::::
