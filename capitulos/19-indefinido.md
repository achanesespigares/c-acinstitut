---
title: Comportamiento indefinido
subtitle: Lo que C no promete
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

Varias veces en el libro ha salido la misma frase: pasarse del máximo de un `int` (capítulo 2), la resta del comparador de `qsort` (capítulo 15), escribir en una `const` (capítulo 17), correr un número 32 bits (capítulo 18). Todos compilan, y todos son **comportamiento indefinido**.

Hasta ahora lo dejábamos para más adelante. Este es el capítulo.

## La pregunta

¿Qué quiere decir que algo sea «indefinido» en C? Si el programa compila y da un resultado, ¿por qué no fiarse de él? ¿Y cómo se encuentran estos errores?

## La idea

El estándar de C distingue tres cosas que no son lo mismo:

- **Definido por la implementación**: el resultado depende del compilador, pero tiene que estar escrito en su manual. `sizeof(long)` es 8 con GCC en x86-64, y `-8 >> 1` es −4, porque GCC lo documenta así (capítulo 18).
- **Sin especificar**: hay varias opciones permitidas, y el compilador elige una sin tener que decir cuál. El orden en que se calculan los argumentos de una función es así.
- **Indefinido**: el estándar no pone ninguna condición. El programa puede dar un resultado, otro, pararse o hacer algo que no tiene que ver con lo que escribiste. Y el compilador no está obligado a avisar.

La tercera es la peligrosa, por una razón que no es obvia. Un programa correcto en C no tiene comportamiento indefinido, así que el compilador puede **suponer que nunca ocurre**, y usar esa suposición para optimizar. Si ocurre, el resultado depende de cómo compiles: lo que funciona con `-O0` puede dejar de funcionar con `-O2`.

## Construcción

Los visualizadores de este capítulo compilan, como siempre, con `-O0`. Lo que hace el mismo programa con `-O2`, optimizado, se ve en el texto: está comprobado con GCC 15.2.

### 1 · Un `int` que se pasa

:::{tip} Predice
`x` vale `INT_MAX`, el mayor `int`. ¿Cuánto vale `x + 1`?
:::

```c
#include <stdio.h>
#include <limits.h>

int main(void) {
    int x = INT_MAX;
    int y = x + 1;
    printf("%d %d\n", x, y);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/19-indefinido-1.json","config":{"etiqueta":"desbordamiento","idea":"Pasarse del máximo de un int es comportamiento indefinido. Aquí da la vuelta a −2147483648, pero C no lo promete.","titulo":"2147483647 + 1"}}
```

Con `-O0`, el procesador suma sin más: `ff ff ff 7f` más 1 es `00 00 00 80`, y con el complemento a dos eso es −2147483648. Escribe `2147483647 -2147483648`.

Pero C no dice que tenga que ser así. Con los enteros **sin signo**, dar la vuelta es lo que manda el estándar, y `UINT_MAX + 1u` vale 0 siempre. Con signo, pasarse es comportamiento indefinido. GCC tiene una herramienta que lo detecta mientras el programa se ejecuta, el **UndefinedBehaviorSanitizer**: con `gcc -fsanitize=undefined`, el mismo programa avisa en la línea 6:

```text
programa.c:6:9: runtime error: signed integer overflow: 2147483647 + 1 cannot be represented in type 'int'
```

### 2 · Comprobar cuando ya es tarde

:::{tip} Predice
`suma_uno` quiere avisar si `x + 1` se ha pasado: si el resultado es menor que `x`, ha dado la vuelta. ¿Escribe `se ha pasado`?
:::

```c
#include <stdio.h>
#include <limits.h>

int suma_uno(int x) {
    int y = x + 1;
    if (y < x)
        printf("se ha pasado\n");
    return y;
}

int main(void) {
    int r = suma_uno(INT_MAX);
    printf("%d\n", r);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/19-indefinido-2.json","config":{"etiqueta":"-O0 frente a -O2","idea":"La comprobación llega después del desbordamiento. Con -O0 funciona; con -O2, GCC la borra, porque supone que el desbordamiento no puede pasar.","titulo":"Un aviso que desaparece"}}
```

Con `-O0`, sí: `y` vale −2147483648, que es menor que `x`, y escribe `se ha pasado`. Parece que la comprobación funciona.

Ahora compila lo mismo con `-O1` o `-O2`. El programa escribe solo `-2147483648`, sin el aviso. GCC razona así: un `int` no se puede pasar, porque sería comportamiento indefinido; entonces `x + 1` es siempre mayor que `x`, `y < x` es siempre falso, y el `if` entero sobra. Lo borra. No es un error de GCC: el programa le había pedido algo que C no define.

Si escribes la condición de una vez, `x + 1 < x`, GCC la convierte en 0 incluso con `-O0`. La manera correcta es comprobar **antes** de sumar, sin pasarse nunca: es el ejercicio 4.

### 3 · Una variable sin valor

:::{tip} Predice
`lee` escribe `x` sin darle ningún valor. ¿Qué escribe?
:::

```c
#include <stdio.h>

void guarda(void) {
    int secreto = 42;
    printf("guarda %d\n", secreto);
}

void lee(void) {
    int x;
    printf("lee %d\n", x);
}

int main(void) {
    guarda();
    lee();
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/19-indefinido-3.json","config":{"notas":{"6":"<code>x</code> no recibe ningún valor. Está en <code>0x7fffffffecbc</code>, la misma dirección que tenía <code>secreto</code>, y sus bytes, <code>2a 00 00 00</code>, son los que dejó allí."},"etiqueta":"sin valor","idea":"Una variable sin valor guarda los restos de lo que hubo antes en su sitio de la pila. Aquí, el secreto de una función que ya terminó.","titulo":"El secreto de guarda"}}
```

Escribe `lee 42`. Mira las direcciones: el marco de `lee` ocupa el sitio que dejó el de `guarda`, y `x` cae justo donde estaba `secreto`. Nadie borró esos bytes al terminar `guarda`, y `x` los lee tal cual.

GCC lo avisa al compilar, en la terminal: `'x' is used uninitialized`. Y el resultado no es de fiar: compilado con `-O2`, el mismo programa escribe `lee 0`. Usar el valor de una variable local que nunca lo ha recibido es comportamiento indefinido.

### 4 · Correr 32 sitios

:::{tip} Predice
Un `unsigned int` tiene 32 bits. ¿Cuánto vale `1u << 32`? ¿Y `1u << 31`?
:::

```c
#include <stdio.h>

int main(void) {
    unsigned int n = 32;
    unsigned int x = 1u << n;
    unsigned int y = 1u << (n - 1);
    printf("%u %u\n", x, y);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/19-indefinido-4.json","config":{"bits":true,"etiqueta":"desplazar","idea":"Correr un número tantos bits como tiene, o más, es indefinido. El procesador usa solo los 5 bits de abajo de la cuenta: 32 se convierte en 0.","titulo":"1 << 32 da 1"}}
```

Uno esperaría 0: el 1 se sale por la izquierda. Pero `x` vale 1. La instrucción de desplazar de los procesadores x86 solo mira los 5 bits de abajo de la cuenta cuando el número es de 32 bits, y 32 es `100000`: sus 5 bits de abajo son 0. Correr 0 sitios deja el 1 donde estaba. `y`, que corre 31 sitios, sí da 2147483648.

Para C, correr un número tantos bits como tiene, o más, es comportamiento indefinido, y cada compilador y cada procesador pueden hacer otra cosa. Compilado con `-O2`, el mismo programa escribe `0 2147483648`: el mismo código da 1 o 0 según cómo lo compiles.

### 5 · Sin especificar no es indefinido

:::{tip} Predice
`siguiente` devuelve 1 la primera vez y 2 la segunda. ¿Qué escribe `printf("%d %d\n", siguiente(), siguiente())`?
:::

```c
#include <stdio.h>

int contador = 0;

int siguiente(void) {
    contador = contador + 1;
    return contador;
}

int main(void) {
    printf("%d %d\n", siguiente(), siguiente());
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/19-indefinido-5.json","config":{"etiqueta":"sin especificar","idea":"C no dice en qué orden se calculan los argumentos de una función. GCC, aquí, calcula primero el de la derecha.","titulo":"2 1"}}
```

Escribe `2 1`. En el visualizador se ve por qué: la primera llamada a `siguiente` es la del segundo argumento, que recibe el 1, y la segunda llamada es la del primero, que recibe el 2. GCC en x86-64 calcula aquí los argumentos de derecha a izquierda.

Esto no es indefinido, sino **sin especificar**: las dos llamadas a `siguiente` no se mezclan: se ejecuta una entera y después la otra, y el estándar solo deja libre cuál va primero. Otro compilador puede escribir `1 2`, y los dos tienen razón. El programa no debería depender de ese orden: si importa, se calculan los argumentos en dos líneas antes de la llamada.

::::{div}
:class: afondo
### 6 · La división que no cabe

:::{tip} Predice
`INT_MIN / -1` debería ser 2147483648. ¿Cabe en un `int`?
:::

```c
#include <stdio.h>
#include <limits.h>

int main(void) {
    int a = INT_MIN;
    int b = -1;
    int c = a / b;
    printf("%d\n", c);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/19-indefinido-6.json","config":{"etiqueta":"SIGFPE","idea":"−2147483648 / −1 no cabe en un int. Es indefinido, y el procesador de x86 para el programa con la misma señal que una división entre cero.","titulo":"SIGFPE sin dividir entre cero"}}
```

No cabe: el mayor `int` es 2147483647, uno menos. El resultado no se puede representar, y eso es comportamiento indefinido, como cualquier otro desbordamiento con signo. Aquí el resultado es drástico: la instrucción de dividir de x86 avisa de un cociente que no cabe con la misma excepción que una división entre cero, y el sistema para el programa con `SIGFPE`. UBSan lo nombra antes de que pase: `division of -2147483648 by -1 cannot be represented in type 'int'`.

### 7 · Cómo se buscan

El comportamiento indefinido no se ve en el código, y a veces tampoco en el resultado. Estas son las herramientas, de la más barata a la más completa:

- **Los avisos de GCC**, con `-Wall -Wextra`. Encuentran los casos que se ven sin ejecutar: una variable usada sin valor (apartado 3) o `i++ + i++` (ejercicio 3).
- **UndefinedBehaviorSanitizer**, con `-fsanitize=undefined`. Vigila cada suma con signo, cada desplazamiento y cada división mientras el programa se ejecuta, y dice el archivo, la línea y la columna.
- **AddressSanitizer**, con `-fsanitize=address` (capítulos 7 y 10). Vigila la memoria: salirse de un array, usar un bloque liberado, liberarlo dos veces.

Ninguna encuentra todo: un sanitizer solo ve lo que pasa en las ejecuciones que pruebas. Se usan juntas mientras se escribe el programa, y el capítulo 23 se dedica a ellas.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Pasarse del máximo de un entero | Indefinido con signo; con `ckd_add` se comprueba | No hay máximo: `2**31` es `2147483648` | Se para mientras se depura; `checked_add` devuelve `None` |
| Leer fuera de un array | Indefinido: lee lo que haya | `IndexError: list index out of range` | No compila si el índice está a la vista; si no, se para: `index out of bounds: the len is 3 but the index is 3` |
| Usar una variable sin valor | Indefinido; GCC avisa | No se puede: el nombre no existe hasta que se le da un valor, y da `NameError` | No compila: error `E0381` |
| Dónde puede haber comportamiento indefinido | En cualquier parte | En ninguna, desde Python | Solo dentro de `unsafe` |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. Rust tiene comportamiento indefinido, pero solo lo puede provocar el código marcado `unsafe`, y quien lo escribe se compromete a que el resto del programa no pueda provocarlo a través de él. En C, cualquier línea puede.
:::

## Conexiones

- El comparador `return *a - *b` del capítulo 15 se desbordaba con números grandes, y UBSan lo encontraba. Ahora ya sabes por qué no basta con que «normalmente funcione».
- C23 añadió `ckd_add`, `ckd_sub` y `ckd_mul`, en `<stdckdint.h>`, para hacer sumas, restas y multiplicaciones que dicen si el resultado cabe, sin pasarse nunca (ejercicio 5). Son la forma segura de la comprobación del apartado 2.

## La grieta

En el apartado 3, `x` leyó el 42 de una función que ya había terminado, porque su marco ocupó el mismo sitio de la pila. ¿Qué hay de verdad en un marco, además de las variables? ¿Dónde guarda una función a dónde tiene que volver, y cómo pide `malloc` la memoria al sistema? Es el capítulo 20, *La pila y el montón por dentro*.

## Ejercicios

1. **¿Qué clase es?** Para cada una, di si está definida, si depende de la implementación, si está sin especificar o si es indefinida: `UINT_MAX + 1u`, `INT_MAX + 1`, `sizeof(long)`, `-8 >> 1`, el orden de `f() + g()`, `1u << 32`.

2. **Con UBSan.** Compila el programa del apartado 1 con `gcc -fsanitize=undefined -g` y ejecútalo. ¿Qué dice? ¿Sigue escribiendo el resultado?

3. **Dos `++` a la vez.** ¿Qué dice GCC con `-Wall` de `int k = i++ + i++;`? ¿Por qué es indefinido, si cada `++` está claro?

4. **Comprobar antes.** Escribe `cabe_la_suma(a, b)`, que diga si `a + b` cabe en un `int` sin hacer la suma, comparando con `INT_MAX - b` o con `INT_MIN - b`. Pruébala con `(INT_MAX, 1)`, `(5, 1)`, `(INT_MIN, -1)` y `(-5, -1)`.

5. **`ckd_add`.** Con `<stdckdint.h>`, de C23, haz la suma de `INT_MAX` y 1 con `ckd_add(&r, INT_MAX, 1)`. ¿Qué devuelve, y qué deja en `r`? ¿Y con 5 y 1?

6. **Un desplazamiento seguro.** Escribe `bit(n)`, que devuelva `1u << n` y 0 si `n` es 32 o más. ¿Qué dan `bit(0)`, `bit(31)` y `bit(32)`?

::::{div}
:class: afondo
7. **Un bucle que no termina.** `for (int j = 1; j > 0; j = j * 2) vueltas = vueltas + 1;` cuenta las vueltas. ¿Cuántas da con `-O0`? Compílalo con `-O2` y ejecútalo con `timeout 2`. ¿Qué pasa, y por qué?

8. **Un `float` que es un `int`.** La función `int f(int *a, float *b) { *a = 1; *b = 2.0f; return *a; }` recibe dos veces la dirección de la misma variable, `f(&x, (float *) &x)`. ¿Qué devuelve con `-O0`? ¿Y con `-O2`? ¿Y con `-O2 -fno-strict-aliasing`?
::::

## Solucionario

1. `UINT_MAX + 1u` está definido: vale 0, porque los enteros sin signo dan la vuelta. `INT_MAX + 1` es indefinido. `sizeof(long)` y `-8 >> 1` dependen de la implementación: aquí son 8 y −4. El orden de `f() + g()` está sin especificar. `1u << 32` es indefinido.
2. Avisa con `programa.c:6:9: runtime error: signed integer overflow: 2147483647 + 1 cannot be represented in type 'int'`, y el programa sigue: escribe `2147483647 -2147483648`. UBSan, por defecto, avisa y continúa.
3. `warning: operation on 'i' may be undefined [-Wsequence-point]`. Los dos `++` cambian `i` en la misma expresión, y C no dice cuál va primero ni cuándo se guarda cada uno: dos cambios de la misma variable sin orden entre ellos son comportamiento indefinido. Aquí escribe `2 1`, pero no hay que fiarse.
4. `if (b > 0) return a <= INT_MAX - b; return a >= INT_MIN - b;`. `INT_MAX - b` no se desborda nunca si `b` es positivo, ni `INT_MIN - b` si es negativo o cero. Da 0, 1, 0 y 1.
5. Con `INT_MAX` y 1, devuelve `true` (1) y deja en `r` el resultado dado la vuelta, −2147483648: sin comportamiento indefinido, porque la suma la hace `ckd_add`, no el `+` de C. Con 5 y 1 devuelve `false` y `r` vale 6.
6. `return n < 32 ? 1u << n : 0;` da 1, 2147483648 y 0.

::::{div}
:class: afondo
7. Con `-O0` da 31 vueltas: `j` llega a 2³⁰, y al doblarse se pasa y da la vuelta a un negativo, que corta el bucle. Con `-O2` no termina, y `timeout` lo para (código 124). GCC razona que un `int` positivo multiplicado por 2 no se puede pasar, así que `j > 0` es siempre verdad, y quita la condición. La solución está en [`comprobaciones/19-indefinido-j.c`](https://github.com/achanesespigares/c-acinstitut/blob/main/comprobaciones/19-indefinido-j.c).
8. Con `-O0`, 1073741824: los bytes del `2.0f` leídos como `int`. Con `-O2`, 1. Escribir a través de un `float *` no puede cambiar un `int`, según las reglas de C, así que GCC devuelve directamente el 1 que acaba de guardar. Es la regla de **aliasing estricto**, que GCC aplica desde `-O2`. Con `-fno-strict-aliasing` deja de aplicarla y vuelve a dar 1073741824. Para mirar los bytes de un `float` como entero se usa `memcpy` (capítulo 18).
::::
