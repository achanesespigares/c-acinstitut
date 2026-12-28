---
title: Decidir y repetir
subtitle: La flecha empieza a saltar
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

Corriges los exámenes de una clase. Coges el primero, miras la nota y decides: aprobado o suspenso. Lo dejas en su montón y coges el siguiente. Haces lo mismo, examen tras examen, hasta que no queda ninguno.

En esa tarea hay dos cosas que los programas de los capítulos anteriores no sabían hacer: **decidir** (hacer una cosa u otra según lo que veas) y **repetir** (hacer lo mismo mientras queden exámenes).

## La pregunta

¿Cómo elige un programa qué línea ejecutar a continuación? ¿Y cómo vuelve atrás para repetir?

## La idea

Hasta ahora, la flecha del visualizador bajaba línea a línea. Las **instrucciones de control** la hacen saltar, y todas funcionan igual: miran una **condición** y, según lo que valga, siguen por un camino o por otro.

- `if` y `else` deciden: si la condición se cumple, se ejecuta un bloque; si no, otro.
- `while` y `for` repiten: mientras la condición se cumpla, vuelven a ejecutar su bloque.

Y en C una condición no es nada especial: es una expresión que da un número. **0 es falso, y cualquier otro número es verdadero.** Una comparación como `nota >= 5` da 1 si se cumple y 0 si no.

## Construcción

### 1 · Decidir: `if` y `else`

Un bloque de instrucciones va entre llaves. El `if` ejecuta el primer bloque si su condición se cumple; si no, el `else` ejecuta el segundo. Con `else if` se encadenan varias preguntas: se hacen en orden, y en cuanto una se cumple, las demás ya no se miran.

:::{tip} Predice
La nota es un 7.5. ¿Cuántas condiciones se comprueban antes de escribir algo?
:::

```c
#include <stdio.h>

int main(void) {
    double nota = 7.5;
    if (nota >= 9) {
        printf("Sobresaliente\n");
    } else if (nota >= 7) {
        printf("Notable\n");
    } else if (nota >= 5) {
        printf("Aprobado\n");
    } else {
        printf("Suspenso\n");
    }
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/04-decidir-1.json","config":{"etiqueta":"if y else","idea":"Las condiciones se miran en orden. La primera que se cumple decide el camino, y el resto del if se salta entero.","titulo":"Una calificación"}}
```

Sigue la flecha: línea 5, `nota >= 9` no se cumple; línea 7, `nota >= 7` sí; línea 8, escribe `Notable`; y de ahí salta a la línea 14. Se han comprobado dos condiciones, y las líneas 9 a 13 no se han tocado.

El orden importa. Si la primera pregunta fuera `nota >= 5`, un 9.5 escribiría `Aprobado` y nunca llegaría a la de `Sobresaliente`.

### 2 · Repetir mientras: `while`

`while` es un `if` que vuelve atrás: comprueba la condición, ejecuta el bloque, y vuelve a comprobarla. Cuando deja de cumplirse, sigue por la línea de después del bloque.

:::{tip} Predice
¿Cuántas veces se comprueba la condición `n > 0`?
:::

```c
#include <stdio.h>

int main(void) {
    int n = 3;
    while (n > 0) {
        printf("%d\n", n);
        n--;
    }
    printf("¡Ya!\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/04-decidir-2.json","config":{"etiqueta":"while","idea":"El while comprueba, ejecuta y vuelve. La condición se comprueba una vez más que vueltas da el bucle: la última es la que dice que se acabó.","titulo":"Cuenta atrás"}}
```

Cuatro veces: con `n` valiendo 3, 2 y 1 se cumple y el bucle da una vuelta; con `n` valiendo 0 ya no, y la flecha salta a la línea 9. Cada vuelta, la flecha sube de la línea 7 a la 5.

Si nada dentro del bloque cambiara `n`, la condición se cumpliría siempre y el programa no terminaría nunca: un **bucle infinito**. Dentro de un `while` tiene que haber algo que acerque la condición a su final.

### 3 · Repetir contando: `for`

Muchos bucles tienen la misma forma: una variable que empieza en un valor, una condición y un paso. `for` los pone los tres en una sola línea:

```text
for (inicio; condición; paso) { bloque }
```

Por ejemplo, 1000 euros al 5 % de interés compuesto, durante tres años.

:::{tip} Predice
¿Cuánto dinero hay después de tres años? ¿Y qué le pasa a `t` cuando se acaba el bucle?
:::

```c
#include <stdio.h>

int main(void) {
    double capital = 1000.0;
    for (int t = 1; t <= 3; t++) {
        capital = capital * 1.05;
        printf("Año %d: %.2f\n", t, capital);
    }
    printf("Al final: %.2f\n", capital);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/04-decidir-3.json","config":{"etiqueta":"for","idea":"El for junta en una línea el inicio, la condición y el paso. Su variable nace al empezar el bucle y desaparece al terminarlo.","titulo":"Interés compuesto"}}
```

1050, 1102.50 y 1157.62 euros. Cada vuelta, la flecha vuelve a la línea 5, donde se hacen el paso, `t++`, y la condición. La línea 5 se visita cuatro veces: tres que dan paso a una vuelta y una última, con `t` valiendo 4, que termina el bucle.

¿1157.62? Mira el valor exacto de `capital` en la memoria: 1157.625, justo en medio de 1157.62 y 1157.63. Esta vez el número se guarda sin error, porque 0.625 son 5/8 y en binario se escribe con tres cifras. Ante un empate exacto, el `printf` de la biblioteca de C de Linux redondea hacia la última cifra par, y el 2 es par. Es el criterio por defecto de la norma de los números en coma flotante, IEEE 754: si los empates se redondearan siempre hacia arriba, en muchas cuentas el error se acumularía en la misma dirección.

`t` se declara dentro del `for`, y solo existe dentro: aparece en el marco de `main` al empezar el bucle y desaparece al terminar. En la línea 9, `t` ya no se puede usar. Una variable vive en el bloque donde se declara, y en ninguno más: es su **ámbito**.

### 4 · Verdadero es 1

Las condiciones se pueden guardar y combinar. `&&` es «y»: se cumple si se cumplen las dos. `||` es «o»: basta con una. `!` es «no»: da la vuelta a una condición.

:::{tip} Predice
Para entrar en un concierto hace falta tener 18 años o ir acompañado. ¿Qué escribe la línea 8?
:::

```c
#include <stdio.h>

int main(void) {
    int edad = 17;
    bool acompanado = true;
    bool mayor = edad >= 18;
    bool puede = mayor || acompanado;
    printf("%d %d %d\n", mayor, puede, !puede);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/04-decidir-4.json","config":{"etiqueta":"&&, || y !","idea":"Una comparación da un número: 1 si se cumple y 0 si no. Con &&, || y ! se combinan como cualquier otra cuenta.","titulo":"Condiciones que se guardan"}}
```

`0 1 0`. `edad >= 18` no se cumple, y `mayor` guarda un 0: mira su byte. `acompanado` es 1, y con `||` basta para que `puede` valga 1. `!puede` es 0.

### 5 · Un `=` de menos

`==` compara; `=` asigna. Confundirlos es el error más famoso de C, porque el programa compila igual.

:::{tip} Predice
`x` vale 3. ¿Se escribe algo?
:::

```c
#include <stdio.h>

int main(void) {
    int x = 3;
    if (x = 5)
        printf("x vale %d\n", x);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/04-decidir-5.json","config":{"etiqueta":"= o ==","idea":"Una asignación también es una expresión: vale lo que guarda. Dentro de un if, x = 5 guarda un 5 y la condición vale 5, que es verdadero.","titulo":"El error más famoso de C"}}
```

Se escribe `x vale 5`. `x = 5` no pregunta nada: guarda un 5 en `x`, y la expresión entera vale 5, que no es 0, así que el `if` se cumple. Mira cómo `x` cambia en la línea 5, la del `if`.

GCC lo sospecha y avisa: `suggest parentheses around assignment used as truth value`. Si de verdad quisieras asignar dentro de un `if`, tendrías que escribir dos paréntesis, `if ((x = 5))`, para que se vea que es a propósito.

### 6 · Elegir entre muchos: `switch`

Cuando una variable entera puede tener varios valores y cada uno lleva a un camino, `switch` es más claro que una cadena de `else if`. Cada `case` es un punto de entrada, y `break` sale del `switch`.

:::{tip} Predice
`dia` vale 2. ¿Qué días se escriben?
:::

```c
#include <stdio.h>

int main(void) {
    int dia = 2;
    switch (dia) {
    case 1:
        printf("lunes\n");
        break;
    case 2:
        printf("martes\n");
    case 3:
        printf("miércoles\n");
        break;
    default:
        printf("otro día\n");
    }
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/04-decidir-6.json","config":{"etiqueta":"switch","idea":"Un case es solo un punto de entrada. Si no hay break, el programa sigue hacia abajo y ejecuta también el case siguiente.","titulo":"Un break que falta"}}
```

`martes` y `miércoles`. El `switch` salta a `case 2:`, escribe `martes` y, como no hay `break`, sigue bajando: entra en el `case 3`, escribe `miércoles` y ahí sí encuentra un `break`. El `default` se ejecuta cuando ningún `case` coincide.

Seguir de un `case` al siguiente se llama *fall-through*, y casi siempre es un descuido. GCC avisa con `-Wextra`: `this statement may fall through`. Cuando es a propósito, C23 tiene una forma de decirlo, `[[fallthrough]];`, justo antes del `case` siguiente, y el aviso desaparece.

::::{div}
:class: afondo
### 7 · El cortocircuito

`&&` y `||` no evalúan siempre sus dos lados. `A && B` mira primero `A`: si es falso, el resultado ya es falso, y `B` **no se calcula**. `A || B` hace lo mismo al revés: si `A` es verdadero, `B` no se calcula. Se llama **evaluación en cortocircuito**, y no es una optimización opcional: el estándar la exige.

Sirve para proteger una cuenta peligrosa con una comprobación delante.

:::{tip} Predice
Las dos condiciones son la misma con los lados cambiados de orden. ¿Qué pasa en cada una?
:::

```c
#include <stdio.h>

int main(void) {
    int n = 0;
    if (n != 0 && 10 / n > 2)
        printf("grande\n");
    printf("primera, bien\n");
    if (10 / n > 2 && n != 0)
        printf("grande\n");
    printf("segunda, bien\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/04-decidir-7.json","config":{"etiqueta":"cortocircuito","idea":"Con &&, si el primer lado es falso, el segundo no se calcula. Por eso el orden de los lados puede ser la diferencia entre seguir y romperse.","titulo":"El orden de los lados"}}
```

En la línea 5, `n != 0` es falso, y `10 / n` no se llega a calcular: el programa sigue. En la línea 8, `10 / n` va primero, y dividir un entero entre cero no tiene respuesta. El procesador para el programa y el sistema le manda la señal `SIGFPE`. En una terminal verías `Floating point exception (core dumped)`, aunque no haya ningún número con decimales: el nombre es histórico. `segunda, bien` no se escribe nunca.

Dividir un entero entre cero es, además, comportamiento indefinido. En x86-64 se rompe así, pero el estándar no lo promete.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Decidir | `if (nota >= 5) { … } else { … }` | `if nota >= 5:` y un bloque sangrado | `if nota >= 5.0 { … } else { … }` |
| Contar del 1 al 3 | `for (int t = 1; t <= 3; t++)` | `for t in range(1, 4):` | `for t in 1..=3` |
| ¿`if (x = 5)`? | Compila (con un aviso) | Error de sintaxis: propone `==` o `:=` | Error: la condición tiene que ser un `bool` |
| ¿Un número como condición? | Sí: 0 es falso | Sí: 0 es falso | No: solo `true` o `false` |
| Dividir un entero entre 0 | Comportamiento indefinido (`SIGFPE` en x86-64) | `ZeroDivisionError` | El programa se para: `attempt to divide by zero`. Si el compilador ve el cero, ni siquiera compila |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. Python marca los bloques con la sangría, y C y Rust, con llaves. Rust no deja usar un número como condición, y así el error del apartado 5 no puede ni compilar.
:::

## Conexiones

- El `CASE WHEN` del [libro de SQL](https://sql.antonychanes.com) es un `switch` que elige un valor, y en SQL una comparación con un dato que falta no es ni verdadera ni falsa.
- Los bucles recorren arrays en el capítulo 7, y estructuras enteras a partir del 11.

## La grieta

El programa del apartado 1 decide la calificación de una sola nota. Para una clase entera, habría que copiar esas nueve líneas para cada alumno. Y la cuenta del interés compuesto, para cada capital, tipo y número de años. ¿Se puede escribir un trozo de código una vez, darle un nombre y usarlo con datos distintos? Son las funciones, y cuando una función llama a otra, la pila por fin tiene más de un marco. Es el capítulo 5.

## Ejercicios

1. **Par o impar.** Escribe un programa que diga si un `int n` es par o impar. Pista: el resto de dividir entre 2.

2. **De tres en tres.** ¿Qué escribe este bucle?

   ```c
   for (int i = 0; i < 10; i += 3)
       printf("%d ", i);
   ```

3. **¿Cuántas vueltas?** Empezando con `int i = 10;`, ¿cuántas vueltas da `while (i > 0) i /= 2;`? Escribe los valores de `i`.

4. **Otra nota.** ¿Qué escribe el programa del apartado 1 con un 6.5? ¿Y con un 9?

5. **`if (nota = 10)`.** ¿Qué escribe este trozo, sea cual sea la nota? ¿Qué dice GCC?

   ```c
   if (nota = 10)
       printf("¡Matrícula!\n");
   ```

6. **Del 1 al 100.** Suma los números del 1 al 100 con un `for`. ¿Cuánto da?

::::{div}
:class: afondo
7. **`do` y `while`.** `do { … } while (condición);` comprueba la condición al final. ¿Cuántas veces escribe `hola` el bucle `do { printf("hola\n"); } while (0);`? ¿Y `while (0) { printf("hola\n"); }`?

8. **Sin ningún `break`.** Quita los dos `break` del `switch` del apartado 6. ¿Qué escribe con `dia` valiendo 2?
::::

## Solucionario

1. `if (n % 2 == 0) printf("par\n"); else printf("impar\n");`. Con `n` valiendo 7 escribe `impar`. Ojo con los negativos: `-7 % 2` es −1, no 1, así que la comparación tiene que ser con 0.
2. `0 3 6 9`. Con `i` valiendo 12, la condición `i < 10` ya no se cumple.
3. 4 vueltas: `i` pasa por 10, 5, 2, 1 y 0. Es una división entera: 5 / 2 es 2, y 1 / 2 es 0.
4. Con un 6.5, `Aprobado`: no llega a 9 ni a 7, pero sí a 5. Con un 9, `Sobresaliente`: `nota >= 9` se cumple, porque `>=` incluye el 9.
5. Escribe `¡Matrícula!` siempre, y además cambia la nota a 10: `nota = 10` asigna y vale 10, que es verdadero. GCC avisa: `suggest parentheses around assignment used as truth value`.
6. 5050. Es la suma que, según la anécdota, hizo Gauss de niño sin bucle: 50 parejas que suman 101.

::::{div}
:class: afondo
7. El `do while` escribe `hola` una vez: el bloque se ejecuta antes de mirar la condición. El `while (0)` no la escribe ninguna: la condición es falsa desde el principio.
8. `martes`, `miércoles` y `otro día`. Sin `break`, desde `case 2:` el programa baja hasta el final del `switch`, `default` incluido.
::::
