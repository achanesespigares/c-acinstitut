---
title: Lo que hace el optimizador
subtitle: El mismo programa, con otras instrucciones
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

Todo lo que has visto en los visualizadores estaba compilado con `-O0`: cada variable tenía su sitio en el marco, cada función guardaba su `rbp` y cada línea hacía exactamente lo que decía. En el capítulo 19 asomó lo contrario: con `-O2`, GCC borró una comprobación y convirtió un bucle en infinito.

En este capítulo se mira qué hace `-O2` con un programa correcto, y cómo comprobarlo.

## La pregunta

¿Qué cambia GCC cuando optimiza? ¿Qué queda de las variables, de las funciones y de los bucles? ¿Y cómo se ve, si el visualizador solo sigue programas sin optimizar?

## La idea

Un compilador no tiene que traducir el programa línea a línea. C solo le exige que el programa haga lo mismo **desde fuera**: lo que escribe en la terminal y en los archivos, y los accesos a las variables `volatile`. Es la regla del **como si** (*as-if*): puede cambiar todo lo demás, como si el programa se ejecutara tal cual.

- Con `-O0`, GCC no aprovecha esa libertad: cada línea se traduce por separado y cada variable vive en la memoria. Así el depurador encuentra lo que espera.
- Con `-O2`, la aprovecha: hace las cuentas al compilar, guarda las variables en registros, copia funciones dentro de otras y quita lo que no sirve.

Para verlo hace falta el **código máquina** que sale de cada versión. La herramienta es `objdump -d`, que desensambla un ejecutable y enseña sus instrucciones.

## Construcción

Los visualizadores de este capítulo son de otro tipo. No ejecutan el programa paso a paso: lo compilan dos veces, con `-O0` y con `-O2`, y ponen el código máquina de las dos versiones debajo del programa. A la izquierda de cada línea, cuántas instrucciones ha hecho GCC con ella en cada versión. Elige una línea (con los botones o tocándola) y se iluminan sus instrucciones. Las de color azul son **copiadas**: el código de otra función que GCC ha puesto ahí.

Las instrucciones son de x86-64. No hace falta leerlas todas: basta con contarlas y fijarse en unas pocas. `mov` copia un valor, `add` y `imul` suman y multiplican, `call` llama a una función, `ret` vuelve, `cmp` y los `j…` comparan y saltan. Lo que empieza por `%` es un registro (`%eax`, `%edi`…); `-0x8(%rbp)` es un sitio del marco; `$0xc` es el número 12 escrito tal cual. Las `nop` no hacen nada: son relleno, para que un salto caiga en una dirección redonda, y no se cuentan.

### 1 · Cuentas que hace GCC

:::{tip} Predice
Con `-O2`, ¿cuántas instrucciones quedarán de las líneas 4 y 5?
:::

```c
#include <stdio.h>

int main(void) {
    int x = 3 * 4;
    int y = x + 1;
    printf("%d\n", y);
    return 0;
}
```

```{anywidget} ../widgets/ensamblador.mjs
{"archivo":"datos/ensamblador/21-optimizador-1.json","config":{"etiqueta":"constantes","idea":"Con -O2, GCC hace las cuentas al compilar: x e y no llegan a existir, y printf recibe directamente 13.","titulo":"x e y no existen","notas":{"3":"Con <code>-O0</code>, <code>main</code> guarda el <code>rbp</code> y reserva 16 bytes para su marco, como en el capítulo 20. Con <code>-O2</code>, no hay <code>rbp</code>: solo <code>sub $0x8,%rsp</code>, para que la pila quede alineada a 16 en el <code>call</code>.","4":"Incluso con <code>-O0</code>, GCC ya ha multiplicado: guarda <code>$0xc</code>, 12, en el sitio de <code>x</code>. Con <code>-O2</code>, <code>x</code> no tiene sitio: no existe.","6":"Con <code>-O2</code>, el 13 ya está calculado: <code>mov $0xd,%edx</code>. Y <code>printf</code> se ha convertido en <code>__printf_chk</code>, una versión que comprueba los formatos (ejercicio 6)."}}}
```

Con `-O0` son 17 instrucciones en `main`, y cada línea tiene las suyas. Con `-O2`, las líneas 4 y 5 no tienen ninguna. GCC ha hecho las cuentas al compilar, y lo único que queda es llamar a `printf` con el 13: `mov $0xd,%edx`. `x` e `y` no llegan a existir en la memoria.

El programa escribe lo mismo, `13`: desde fuera, nadie puede saber si `x` existió.

### 2 · Una función que desaparece

:::{tip} Predice
`main` llama a `suma`. Con `-O2`, ¿seguirá habiendo un `call`?
:::

```c
#include <stdio.h>

int suma(int a, int b) {
    int s = a + b;
    return s;
}

int main(void) {
    int x = 3 * 4;
    int y = suma(x, 1);
    printf("%d\n", y);
    return 0;
}
```

```{anywidget} ../widgets/ensamblador.mjs
{"archivo":"datos/ensamblador/21-optimizador-2.json","config":{"etiqueta":"inline","idea":"Con -O2, GCC copia suma dentro de main (inline), y con la copia hace la cuenta al compilar. El call a suma desaparece.","titulo":"Una llamada que no se hace","notas":{"4":"Con <code>-O2</code>, esta línea es una sola instrucción: <code>lea (%rdi,%rsi,1),%eax</code>, que suma los dos argumentos sin pasar por la memoria.","10":"Con <code>-O0</code>, aquí está el <code>call</code> a <code>suma</code>. Con <code>-O2</code>, no queda nada: GCC ha copiado <code>suma</code> dentro de <code>main</code> y ha hecho 12 + 1 al compilar."}}}
```

Con `-O0`, la línea 10 prepara los argumentos y hace `call` a `suma`, que crea su marco, suma y vuelve. Con `-O2`, en `main` no queda ninguna llamada a `suma`: GCC ha copiado su código dentro de `main` (lo llama *inline*, «en línea»), y con la copia delante ha visto que todo era 12 + 1. `main` es la misma que en el apartado 1.

`suma` sigue en el ejecutable, con su cuenta reducida a una instrucción, porque otro archivo del programa podría llamarla (capítulo 17). Si fuera `static`, nadie más podría, y GCC la quitaría (ejercicio 3).

### 3 · Código que no sirve

:::{tip} Predice
El bucle calcula `t`, pero nadie lo usa. ¿Qué hace GCC con él?
:::

```c
#include <stdio.h>

int main(void) {
    int t = 0;
    for (int i = 0; i < 1000; i++)
        t = t + i * i;
    int x = 5;
    printf("%d\n", x);
    return 0;
}
```

```{anywidget} ../widgets/ensamblador.mjs
{"archivo":"datos/ensamblador/21-optimizador-3.json","config":{"etiqueta":"código muerto","idea":"t no se usa: el bucle no cambia nada de lo que se ve desde fuera, y con -O2 desaparece entero.","titulo":"Un bucle que no se ejecuta","notas":{"5":"Con <code>-O0</code>, el bucle da sus 1000 vueltas. Con <code>-O2</code>, no queda ni una instrucción de él."}}}
```

Con `-O2`, del bucle no queda nada. Dar mil vueltas para calcular un `t` que nadie escribe no cambia lo que se ve desde fuera, así que, por la regla del como si, GCC puede quitarlo. Es **código muerto**.

Por eso medir la velocidad de un programa es delicado: si el resultado no se usa, el optimizador puede quitar justo lo que querías medir (capítulo 25).

### 4 · Una recursión que es un bucle

:::{tip} Predice
`factorial` se llama a sí misma. Con `-O2`, ¿quedará algún `call` dentro de `factorial`?
:::

```c
#include <stdio.h>

int factorial(int n) {
    if (n <= 1)
        return 1;
    return n * factorial(n - 1);
}

int main(void) {
    printf("%d\n", factorial(5));
    return 0;
}
```

```{anywidget} ../widgets/ensamblador.mjs
{"archivo":"datos/ensamblador/21-optimizador-4.json","config":{"etiqueta":"recursión","idea":"Con -O2, factorial ya no se llama a sí misma: es un bucle que multiplica. Y main ni siquiera la llama: el 120 está calculado al compilar.","titulo":"Sin marcos que apilar","notas":{"6":"Con <code>-O0</code>, aquí está el <code>call</code> de <code>factorial</code> a sí misma. Con <code>-O2</code>, un <code>imul</code> que multiplica y un salto hacia atrás: un bucle.","10":"Con <code>-O2</code>, <code>main</code> pasa a <code>printf</code> el número <code>$0x78</code>, que es 120: <code>factorial(5)</code> ya está calculado."}}}
```

Con `-O0`, `factorial(5)` apila cinco marcos, como en el capítulo 20. Con `-O2`, `factorial` no se llama a sí misma: es un bucle de cuatro instrucciones (`imul`, `sub`, `cmp`, `jne`) que va multiplicando. Ya no hay marcos que apilar, y una `factorial` así no puede desbordar la pila.

Y `main` ni siquiera la llama. Con el 5 a la vista, GCC ha calculado `factorial(5)` al compilar, y pasa a `printf` el 120 (`$0x78`).

### 5 · Un bucle desenrollado

:::{tip} Predice
`suma_hasta(n)` suma de 1 a `n`, de uno en uno. ¿Cuántos números sumará en cada vuelta la versión de `-O2`?
:::

```c
#include <stdio.h>

int suma_hasta(int n) {
    int s = 0;
    for (int i = 1; i <= n; i++)
        s = s + i;
    return s;
}

int main(void) {
    printf("%d\n", suma_hasta(100));
    return 0;
}
```

```{anywidget} ../widgets/ensamblador.mjs
{"archivo":"datos/ensamblador/21-optimizador-5.json","config":{"etiqueta":"desenrollar","idea":"Con -O2, cada vuelta del bucle suma dos números, i e i + 1, de una vez: la mitad de vueltas y de comparaciones.","titulo":"De dos en dos","notas":{"6":"Con <code>-O2</code>, la suma es <code>lea 0x1(%rdx,%rax,2),%edx</code>: s + 2·i + 1, que es sumar <code>i</code> e <code>i + 1</code> a la vez. Y el contador avanza de 2 en 2: <code>add $0x2,%eax</code>.","11":"Con <code>-O2</code>, <code>main</code> pasa a <code>printf</code> <code>$0x13ba</code>, 5050, calculado al compilar."}}}
```

Con `-O2`, cada vuelta del bucle suma dos números a la vez, `i` e `i + 1`, en una sola instrucción, `lea 0x1(%rdx,%rax,2),%edx`, que calcula `s + 2·i + 1`. El contador va de 2 en 2, así que hay la mitad de vueltas y de comparaciones. Es **desenrollar** el bucle. Antes de entrar, unas instrucciones miran si `n` es par o impar, para sumar el que sobra.

El programa entero ni siquiera usa ese bucle: `main` pasa a `printf` el 5050 ya calculado (`$0x13ba`). La versión desenrollada solo se ejecutaría si otro archivo llamara a `suma_hasta`.

::::{div}
:class: afondo
### 6 · Cuatro sumas a la vez

:::{tip} Predice
El programa suma los 1000 números de un array. ¿Se puede sumar más de un número en una instrucción?
:::

```c
#include <stdio.h>

int v[1000];

int main(void) {
    for (int i = 0; i < 1000; i++)
        v[i] = i;
    int s = 0;
    for (int i = 0; i < 1000; i++)
        s = s + v[i];
    printf("%d\n", s);
    return 0;
}
```

```{anywidget} ../widgets/ensamblador.mjs
{"archivo":"datos/ensamblador/21-optimizador-6.json","config":{"etiqueta":"vectorizar","idea":"Con -O2, GCC usa los registros de 16 bytes del procesador (%xmm0…): cada instrucción paddd suma cuatro int a la vez.","titulo":"Cuatro sumas a la vez","notas":{"10":"Con <code>-O2</code>, <code>paddd (%rdx),%xmm0</code> suma de golpe cuatro <code>int</code> de <code>v</code>, 16 bytes, a los cuatro que lleva <code>%xmm0</code>. Al final, unas instrucciones juntan las cuatro sumas parciales en una.","11":"La información de depuración pone estas instrucciones en la copia de <code>printf</code>, pero las que usan <code>%xmm</code> son el final de la suma: <code>psrldq</code> corre los bytes del registro y <code>paddd</code> suma las mitades, hasta que las cuatro sumas parciales quedan en una, que <code>movd</code> lleva a <code>%edx</code> para <code>printf</code>."}}}
```

Los procesadores x86-64 tienen registros de 16 bytes, `%xmm0` hasta `%xmm15`, y instrucciones que trabajan con todo el registro de una vez. `paddd` suma cuatro `int` con cuatro `int`. Con `-O2`, GCC **vectoriza** el bucle: va sumando de cuatro en cuatro en `%xmm0`, y al final junta las cuatro sumas parciales. El primer bucle, el que rellena `v`, también: `movaps` guarda cuatro números de una vez. GCC lo hace con `-O2` desde la versión 12, solo cuando le sale claramente a cuenta; con `-O3`, vectoriza mucho más (ejercicio 7).

`v` es global, así que su relleno sí se ve desde fuera (otro archivo podría leerla), y GCC no lo quita.

### 7 · Depurar un programa optimizado

Para el depurador, un programa optimizado es incómodo. En el apartado 1 compilado con `-O2`, gdb todavía sabe que `x` vale 12, porque GCC lo apunta en la información de depuración. Pero `print &x` contesta `Can't take address of "x" which isn't an lvalue`: `x` no tiene dirección, porque no está en la memoria. Otras veces gdb solo dice `<optimized out>`, o salta de una línea a otra en un orden que no es el del programa.

Por eso los visualizadores del libro usan `-O0`, y por eso, para depurar, el manual de GCC recomienda `-Og`: optimiza lo que no estorba al depurador (capítulo 22).
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Quién optimiza | GCC, con `-O1`, `-O2`, `-O3`, `-Os` | El compilador a *bytecode*, poco: por ejemplo, hace las cuentas con constantes | `rustc -O` o `cargo build --release` |
| Cómo se ve el resultado | `objdump -d` o `gcc -S` | `dis.dis(…)`: `x = 3 * 4` es `LOAD_CONST 12` | `rustc --emit asm` |
| `suma(12, 1)`, sin optimizar y optimizando | 1 `call` a `suma`, y ninguno con `-O2` | Siempre se llama | 1 `call` a `suma`, y ninguno con `-O` |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. En Python, el *bytecode* lo ejecuta un intérprete, instrucción a instrucción: no hay código máquina que desensamblar.
:::

## Conexiones

- El capítulo 19 enseñó la otra cara: el optimizador supone que no hay comportamiento indefinido. Con un programa correcto, como los de este capítulo, el resultado es el mismo con `-O0` que con `-O2`. Con uno incorrecto, no tiene por qué.
- El capítulo 25 mide la velocidad. Lo que has visto aquí (código muerto, cuentas hechas al compilar) es lo primero que hay que tener en cuenta para que una medida sea de verdad.

## La grieta

Ya sabes leer el programa por dentro: la pila, el montón, las secciones del ejecutable, el código máquina. Pero cuando un programa falla, ¿cómo se busca el error sin un visualizador hecho a medida? Con la herramienta con la que está hecho el visualizador: **gdb**. Empieza la parte V con el capítulo 22, *Depurar con gdb*.

## Ejercicios

1. **Cinco niveles.** Compila el programa del apartado 5 con `-O0`, `-O1`, `-O2`, `-O3` y `-Os`, y cuenta las instrucciones de `suma_hasta` con `objdump -d --disassemble=suma_hasta` (sin contar las `nop`). ¿Cuál da menos? ¿Y más?

2. **`volatile`.** En el programa del apartado 1, declara `volatile int x = 3 * 4;`. ¿Qué queda de `x` con `-O2`?

3. **`static`.** Con `static int suma(int a, int b)`, ¿aparece `suma` en el ejecutable de `-O2`? Míralo con `nm`. ¿Y con `-O0`?

4. **Sin copiar.** Compila el programa del apartado 2 con `-O2 -fno-inline`. ¿Vuelve el `call` a `suma`?

5. **`printf` sin `%`.** Compila `printf("Hola\n");` con `-O0` y con `-O2`. ¿A qué función llama de verdad?

6. **`__printf_chk`.** `echo | gcc -O2 -dM -E -` escribe las macros que GCC define antes de compilar. Busca `_FORTIFY_SOURCE`. ¿Qué vale con `-O2`? ¿Y con `-O0`? ¿Qué tiene que ver con `__printf_chk`?

::::{div}
:class: afondo
7. **Con y sin vectorizar.** Cuenta las instrucciones con `%xmm` de `main` en el programa del apartado 6 con `-O2` y con `-O2 -fno-tree-vectorize`. Y las de `suma_hasta` del apartado 5 con `-O3`.

8. **gdb con `-O2`.** Compila el programa del apartado 1 con `-g -O2`, para en `main` con gdb y pide `print x`, `print y` y `print &x`. Repite con `-O0`, parando en la línea 6. ¿Qué cambia?
::::

## Solucionario

1. `-O0`: 16. `-O1`: 14. `-O2`: 21. `-O3`: 50. `-Os`: 10. La que menos, `-Os`, que optimiza el tamaño. La que más, `-O3`, que vectoriza el bucle (ejercicio 7). Optimizar no siempre es encoger: `-O2` desenrolla el bucle, y eso cuesta instrucciones.
2. Con `volatile`, `x` vuelve a la memoria: `movl $0xc,0xc(%rsp)` la guarda, y `mov 0xc(%rsp),%edx` la vuelve a leer antes de sumar 1. Un acceso a una variable `volatile` cuenta como algo que se ve desde fuera, y la regla del como si no deja quitarlo.
3. Con `-O2`, no: `nm` no la encuentra. Es `static`, nadie de fuera puede llamarla, y su única llamada está copiada en `main`, así que GCC no la escribe. Con `-O0` sí está: `t suma`, con la `t` minúscula de los símbolos locales (capítulo 17).
4. Sí: `call` a `suma` en `main`. `-fno-inline` prohíbe copiar funciones, y sin la copia GCC ya no puede hacer la cuenta al compilar.
5. A `puts`, con `-O0` y con `-O2`. Un `printf` con un texto fijo que acaba en `\n` es lo mismo que `puts`, que no tiene que buscar `%` en el texto, y GCC lo cambia incluso sin optimizar.
6. Con `-O2`, `#define _FORTIFY_SOURCE 3`; con `-O0`, nada. El GCC de Ubuntu define `_FORTIFY_SOURCE` cuando se optimiza, y entonces los archivos de cabecera de glibc cambian `printf` por `__printf_chk`, que comprueba el formato mientras el programa se ejecuta. Por eso, en el apartado 1, la llamada de `-O2` es a `__printf_chk`.

::::{div}
:class: afondo
7. Con `-O2`, `main` tiene 16 instrucciones con `%xmm`; con `-fno-tree-vectorize`, ninguna. `suma_hasta` con `-O3` tiene 13: `-O3` también la vectoriza, sumando cuatro `i` de cada vez.
8. Con `-O2`, `print x` da `12` y `print y` da `13`: gdb los sabe por la información de depuración. Pero `print &x` da `Can't take address of "x" which isn't an lvalue`: no está en la memoria. Con `-O0`, `print &x` da `(int *) 0x7fffffffecd8`, su sitio en el marco de `main`.
::::
