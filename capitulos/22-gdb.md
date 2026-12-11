---
title: Depurar con gdb
subtitle: Parar el programa y preguntarle
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

Todos los visualizadores del libro están hechos con el mismo instrumento. Por debajo, cada uno es una sesión de **gdb**, el depurador de GNU: un programa que ejecuta otro, lo para donde le digas y te deja mirar dentro. Las pilas por dentro del capítulo 20, las globales del 17, el montón del 10… todo eso lo preguntó gdb.

Ahora lo vas a usar tú. Tus programas los puedes ver en el [Laboratorio](laboratorio.md), mientras su intérprete sepa ejecutarlos. gdb sirve con todos, también con los programas de verdad, de muchos archivos y con sus bibliotecas.

## La pregunta

Un programa da un resultado que no es, o se rompe con un `Segmentation fault`. ¿Cómo se encuentra el error sin llenar el programa de `printf`? ¿Cómo se para justo antes de la línea sospechosa? ¿Y cómo se averigua quién ha cambiado una variable que nadie debería tocar?

## La idea

gdb ejecuta tu programa como un pasajero que puede pedir que el autobús pare. Se le dan órdenes en su propia línea, la que empieza por `(gdb)`:

- **dónde parar**: `break` pone una **parada** (*breakpoint*) en una línea o en una función, y `watch` **vigila** una variable y para cuando cambia;
- **cómo avanzar**: `run` arranca el programa, `next` ejecuta una línea, `step` entra en una función, `finish` sale de ella, `continue` sigue hasta la siguiente parada;
- **qué mirar**: `print` calcula una expresión con los valores de ahora, `backtrace` enseña la pila de llamadas, `x` enseña la memoria tal cual.

Para que gdb sepa de qué línea sale cada instrucción y dónde está cada variable, el programa se compila con **`-g`**, que guarda esa información dentro del ejecutable. Y con **`-O0`**, para que cada variable siga en su sitio (capítulo 21).

## Construcción

Los visualizadores de este capítulo son de otro tipo: son sesiones de gdb grabadas, orden a orden. Arriba está el programa: la línea marcada es la que el programa va a ejecutar ahora, y un punto rojo a la izquierda señala cada parada. Debajo, la terminal, con las órdenes y lo que contesta gdb; lo que escribe el programa sale en verde. Pulsa «Orden ▶» para dar la siguiente.

Las sesiones son de verdad: las ha grabado gdb 15 con estos programas, compilados con GCC 15. Si las repites en tu ordenador, algunas direcciones de la pila pueden salir un poco distintas, porque dependen de las variables de entorno del sistema; para grabarlas, se han quitado todas (`unset environment`). También se han quitado dos líneas que gdb escribe al arrancar cada programa sobre los hilos («`[Thread debugging using libthread_db enabled]`»…), que aquí no dicen nada.

### 1 · Parar y preguntar

:::{tip} Predice
Las notas son 7, 8, 9 y 9. ¿Qué media escribe el programa?
:::

```c
#include <stdio.h>

int main(void) {
    int notas[4] = {7, 8, 9, 9};
    int suma = 0;
    for (int i = 0; i < 4; i++)
        suma = suma + notas[i];
    double media = suma / 4;
    printf("media = %.2f\n", media);
    return 0;
}
```

```{anywidget} ../widgets/gdb.mjs
{"archivo":"datos/gdb/22-gdb-1.json","config":{"etiqueta":"break · print","idea":"Una parada antes de la línea sospechosa, y print para probar las cuentas con los valores de verdad: el error está en la división.","titulo":"Una media que no es","ordenes":["break 8","run","print suma","print notas","print suma / 4","print suma / 4.0","next","print media","continue"],"notas":{"1":"Con el programa sin arrancar, gdb solo sabe dónde estará la línea 8 dentro del ejecutable: <code>0x11c6</code> es la distancia desde su principio. Con el programa en marcha será <code>0x5555555551c6</code> (capítulo 17).","2":"Las líneas 4 a 7 ya se han ejecutado, el bucle entero incluido.","3":"33 = 7 + 8 + 9 + 9: la suma está bien.","4":"gdb sabe que <code>notas</code> es un array de 4 <code>int</code>, y lo enseña entero.","5":"<code>print</code> calcula como C: entre dos <code>int</code>, la división es entera, y 33 / 4 da 8. Ahí está el error.","6":"Con <code>4.0</code>, la división es de <code>double</code>: 8.25, lo que debería salir.","8":"<code>media</code> es <code>double</code>, pero vale 8: la división se hizo entera antes de guardarla."}}}
```

El programa escribe `media = 8.00`, y la media de 7, 8, 9 y 9 es 8.25. En lugar de adivinar, se para el programa antes de la línea 8 y se le pregunta. `print suma` da 33, que está bien. `print suma / 4` da 8: gdb calcula las expresiones como C, y en C, `33 / 4` entre dos `int` es una división entera (capítulo 3). Con `4.0` sale 8.25. El error queda localizado sin cambiar ni una línea del programa.

Fíjate en lo que significa la línea marcada: es la **siguiente** que se va a ejecutar. Cuando gdb se para en la línea 8, `media` todavía no tiene su valor. Y cada `print` deja su resultado con un nombre, `$1`, `$2`…, que se puede usar en otra orden: `print $3 * 2`.

### 2 · Entrar en una función y salir

:::{tip} Predice
`step` y `next` ejecutan una línea. En la línea 11, que llama a `cuadrado`, ¿en qué se diferencian?
:::

```c
#include <stdio.h>

int cuadrado(int x) {
    int c = x * x;
    return c;
}

int suma_cuadrados(int n) {
    int s = 0;
    for (int i = 1; i <= n; i++)
        s = s + cuadrado(i);
    return s;
}

int main(void) {
    printf("%d\n", suma_cuadrados(3));
    return 0;
}
```

```{anywidget} ../widgets/gdb.mjs
{"archivo":"datos/gdb/22-gdb-2.json","config":{"etiqueta":"step · finish · backtrace","idea":"next pasa por encima de las funciones; step entra en ellas. backtrace enseña quién llamó a quién, y finish termina la función y dice qué devuelve.","titulo":"Dentro y fuera de cuadrado","ordenes":["break suma_cuadrados","run","next","next","step","backtrace","finish","next","info locals","delete","continue"],"notas":{"1":"Con el nombre de una función, gdb para en su primera línea con código propio: la 9. Antes de ella, la función ya ha preparado su marco (capítulo 20).","5":"Con <code>next</code>, <code>cuadrado</code> se habría ejecutado entera sin parar, y gdb habría seguido en <code>suma_cuadrados</code>.","6":"Las direcciones de <code>#1</code> y <code>#2</code> son las de vuelta del capítulo 20: dónde seguirá cada función cuando termine la que tiene dentro.","8":"La línea 11 termina: <code>s</code> pasa a valer 1. gdb vuelve a la línea del <code>for</code>, que ahora hace el <code>i++</code>.","9":"<code>n</code> no sale: es un argumento, no una variable local. Para verlo, <code>info args</code>."}}}
```

`next` ejecuta la línea entera, con las funciones a las que llame. `step` entra en la primera función a la que llama la línea, si es del programa: de `printf`, que es de la biblioteca de C y no tiene información de depuración, no hay líneas en las que parar, y `step` pasa por encima.

Dentro de `cuadrado`, `backtrace` enseña la pila de llamadas, de dentro afuera: `#0` es `cuadrado`, con `x=1`; `#1`, `suma_cuadrados`, parada en la línea 11; `#2`, `main`, en la línea 16. Es la cadena de marcos del capítulo 20, contada por gdb. Y `finish` deja terminar la función en la que está: vuelve a la línea 11 y dice qué ha devuelto `cuadrado`, 1, que también guarda en `$1`. El resto de la línea, la suma y la asignación, aún no se ha hecho.

### 3 · Parar solo cuando interesa

:::{tip} Predice
Las temperaturas son todas negativas, y la máxima es −1. ¿Qué escribe el programa? Y si pones una parada en la línea 8, ¿cuántas veces se para?
:::

```c
#include <stdio.h>

int main(void) {
    int t[6] = {-3, -7, -1, -9, -2, -5};
    int max = 0;
    for (int i = 0; i < 6; i++)
        if (t[i] > max)
            max = t[i];
    printf("máxima = %d\n", max);
    return 0;
}
```

```{anywidget} ../widgets/gdb.mjs
{"archivo":"datos/gdb/22-gdb-3.json","config":{"etiqueta":"condición","idea":"Una parada que nunca se cumple también es una pista. Con una condición, gdb solo para en la vuelta que interesa.","titulo":"Una máxima de 0 grados","ordenes":["break 8","run","break 7 if i == 2","run","print t[i]","print max","print t[i] > max","info breakpoints","continue"],"notas":{"2":"La parada 1 no se ha cumplido nunca: la línea 8 no se ha ejecutado ni una vez. Así que <code>t[i] > max</code> no ha sido verdad en ninguna vuelta.","3":"Con el programa ya cargado una vez, gdb sabe la dirección de verdad de la línea 7: <code>0x5555555551be</code>.","4":"<code>run</code> empieza el programa entero otra vez. En la línea 7, gdb ha comprobado la condición con <code>i</code> valiendo 0 y 1, y no ha parado.","5":"−1, la máxima de verdad.","6":"<code>max</code> empezó en 0, y ningún número de <code>t</code> es mayor que 0.","7":"En C, falso es 0. El error está en la línea 5: <code>max</code> debería empezar en <code>t[0]</code> (ejercicio 4).","8":"La parada 1 no dice <code>breakpoint already hit</code>: no se ha cumplido nunca. La 2, una vez, y lleva su condición."}}}
```

La parada en la línea 8 no salta nunca: el programa termina sin pararse. Eso ya dice algo: `max = t[i]` no se ha ejecutado ni una vez, así que la comparación de la línea 7 ha salido falsa en todas las vueltas.

Para ver por qué, no hace falta pararse seis veces en la línea 7. Con **`break 7 if i == 2`**, gdb comprueba la condición cada vez que el programa llega a la línea 7, y solo para cuando es verdad: en la vuelta de `t[2]`, que es −1. `print t[i] > max` da 0, falso: −1 no es mayor que 0. El error no está en la comparación, sino en el valor con el que empieza `max`.

### 4 · Dónde se rompe

:::{tip} Predice
La segunda llamada a `ultimo` recibe una lista vacía, `NULL`. ¿En qué línea se romperá el programa?
:::

```c
#include <stdio.h>
#include <stdlib.h>

struct nodo {
    int valor;
    struct nodo *sig;
};

struct nodo *nuevo(int valor, struct nodo *sig) {
    struct nodo *n = malloc(sizeof *n);
    if (n == NULL)
        exit(1);
    n->valor = valor;
    n->sig = sig;
    return n;
}

int ultimo(struct nodo *lista) {
    struct nodo *p = lista;
    while (p->sig != NULL)
        p = p->sig;
    return p->valor;
}

int main(void) {
    struct nodo *a = nuevo(10, nuevo(20, NULL));
    printf("último: %d\n", ultimo(a));
    struct nodo *vacia = NULL;
    printf("último: %d\n", ultimo(vacia));
    return 0;
}
```

```{anywidget} ../widgets/gdb.mjs
{"archivo":"datos/gdb/22-gdb-4.json","config":{"etiqueta":"SIGSEGV","idea":"Sin paradas: run y esperar a que se rompa. gdb se queda en la línea que falla, con el programa vivo, y backtrace dice desde dónde se llegó.","titulo":"La lista vacía","ordenes":["run","backtrace","print p","print p->sig","frame 1","info locals","kill"],"notas":{"1":"Antes de romperse, el programa ha escrito <code>último: 20</code>: la primera llamada ha ido bien.","2":"A <code>ultimo</code> la ha llamado <code>main</code> desde la línea 29, con <code>lista=0x0</code>: es la segunda llamada.","3":"<code>p</code> es NULL.","4":"<code>sig</code> está 8 bytes después del principio del nodo (capítulo 11). Leer <code>p->sig</code> con <code>p</code> NULL es leer la dirección 8, que no es de nadie: es lo que ha hecho la línea 20.","6":"<code>a</code> señala el primer nodo de la lista buena; <code>vacia</code> es NULL, y es lo que se ha pasado a <code>ultimo</code>."}}}
```

Sin gdb, el programa escribe `último: 20` y muere con `Segmentation fault`, sin decir dónde. Con gdb basta `run`: cuando llega la señal `SIGSEGV`, gdb no deja morir al programa, sino que lo para en la instrucción que falla, en la línea 20. `backtrace` dice cómo se llegó: desde `main`, en la línea 29, con `lista=0x0`.

`print p->sig` contesta `Cannot access memory at address 0x8`: con `p` en NULL, `p->sig` está en la dirección 0 + 8, porque `sig` está 8 bytes después del principio del nodo. Esa dirección no es de nadie, y leerla es lo que ha roto el programa. `frame 1` cambia al marco de `main` sin mover el programa, para mirar sus variables. El arreglo: que `ultimo` compruebe si la lista está vacía antes de entrar en el bucle.

### 5 · Quién ha cambiado esto

:::{tip} Predice
`main` pone `total` a 25 y llama a `borra`, que solo toca `notas`. ¿Qué escribe el programa?
:::

```c
#include <stdio.h>

int notas[3];
int total;

void borra(int n) {
    for (int i = 0; i <= n; i++)
        notas[i] = 0;
}

int main(void) {
    total = 25;
    borra(3);
    printf("total = %d\n", total);
    return 0;
}
```

```{anywidget} ../widgets/gdb.mjs
{"archivo":"datos/gdb/22-gdb-5.json","config":{"etiqueta":"watch","idea":"watch para el programa cuando cambia una variable, lo cambie quien lo cambie: también una línea que no la nombra.","titulo":"Un total que se borra solo","ordenes":["watch total","run","continue","backtrace","print i","print n","print &notas[3]","print &total","delete","continue"],"notas":{"1":"<code>total</code> es global: se puede vigilar antes de arrancar el programa.","2":"El primer cambio es el esperado: la línea 12, <code>total = 25</code>.","3":"Este no se esperaba: <code>total</code> pasa a 0 dentro de <code>borra</code>, que no lo nombra. La instrucción que lo ha escrito es la de <code>notas[i] = 0</code>, la línea 8; gdb marca la 7 porque lo siguiente es el <code>i++</code>.","5":"<code>i</code> vale 3: la línea 8 acaba de escribir en <code>notas[3]</code>, que no existe.","7":"La dirección de <code>notas[3]</code> tiene otro nombre: <code>&lt;total&gt;</code>.","8":"Es la misma. <code>notas</code> y <code>total</code> están seguidas en <code>.bss</code> (capítulo 17), y <code>notas[3]</code> cae encima de <code>total</code>. El error es el <code>&lt;=</code> de la línea 7.","10":"Por eso escribe <code>total = 0</code>."}}}
```

El programa escribe `total = 0`, y ninguna línea de `borra` nombra `total`. Buscar en el código quién lo escribe no sirve. **`watch total`** sí: gdb para el programa cada vez que cambia `total`, lo cambie quien lo cambie. La vigilancia la hace el propio procesador (`Hardware watchpoint`), así que el programa no va más lento.

La segunda parada es la buena: `total` pasa de 25 a 0 dentro de `borra`, con `i` valiendo 3. `notas` tiene 3 elementos, del 0 al 2, y el bucle llega hasta `i <= n`, es decir, hasta `notas[3]`. `print &notas[3]` lo confirma: esa dirección es la de `total`. Las dos globales están seguidas en la memoria, y escribir uno más allá del final de `notas` es escribir en `total`. Es comportamiento indefinido (capítulo 19): en este ordenador se ha visto así, pero C no promete nada.

::::{div}
:class: afondo
### 6 · La memoria con los ojos de gdb

:::{tip} Predice
`n` vale 258. ¿Qué cuatro bytes hay en su sitio, y en qué orden?
:::

```c
#include <stdio.h>

int suma(int a, int b) {
    int s = a + b;
    return s;
}

int main(void) {
    char nombre[] = "Ana";
    int n = 258;
    printf("%s %d\n", nombre, suma(n, 1));
    return 0;
}
```

```{anywidget} ../widgets/gdb.mjs
{"archivo":"datos/gdb/22-gdb-6.json","config":{"etiqueta":"x · info frame","idea":"x enseña la memoria sin mirar tipos, como le pidas: texto, bytes, enteros o direcciones. Con ella se ve lo que dibujaban los visualizadores del capítulo 20.","titulo":"Bytes, texto y direcciones","ordenes":["break suma","run","up","x/s nombre","x/4xb &n","x/dw &n","down","x/2ag $rbp","info frame","continue"],"notas":{"3":"<code>up</code> sube un marco: a <code>main</code>, la función que llamó a <code>suma</code>.","4":"<code>x/s</code> lee bytes hasta el 0 y los enseña como texto.","5":"Cuatro bytes (<code>4</code>, <code>b</code>) en hexadecimal (<code>x</code>): <code>02 01 00 00</code>. 258 es <code>0x102</code>, con el byte de menos peso primero (capítulo 2).","6":"Los mismos bytes, leídos como un entero de 4 bytes (<code>w</code>) en decimal (<code>d</code>): 258.","8":"Dos palabras de 8 bytes (<code>g</code>) desde <code>rbp</code>, como direcciones (<code>a</code>): el <code>rbp</code> guardado de <code>main</code> y la dirección de vuelta, <code>&lt;main+56&gt;</code>, 56 bytes después del principio de <code>main</code>. Son las dos palabras de lo alto del marco del capítulo 20.","9":"Lo mismo, contado por gdb: <code>saved rip</code> es la dirección de vuelta, y está guardada en <code>0x7fffffffecb8</code>, justo encima del <code>rbp</code> guardado, en <code>0x7fffffffecb0</code>."}}}
```

`print` enseña los valores según su tipo. **`x`** (de *examine*) no mira tipos: enseña la memoria a partir de una dirección, en el formato que le pidas. Se escribe `x/nfu dirección`: `n` dice cuántos, `f` en qué formato (`x` hexadecimal, `d` decimal, `s` texto, `a` dirección) y `u` de qué tamaño (`b` 1 byte, `h` 2, `w` 4, `g` 8). `x/4xb &n` da `02 01 00 00`, los bytes de 258 en el orden en que están (capítulo 2). Y `x/2ag $rbp`, en el marco de `suma`, da las dos palabras de lo alto del marco del capítulo 20: el `rbp` guardado de `main` y la dirección de vuelta, que gdb traduce a `<main+56>`.

`up` y `down` cambian de marco, como `frame 1` en el apartado 4. Y `$rbp` es el registro `rbp` del marco elegido: gdb deja usar los registros en las expresiones con un `$` delante.

### 7 · gdb sin teclear

Todas las órdenes de gdb se pueden dar desde la línea de órdenes, sin abrir la sesión: con `-batch`, gdb ejecuta las órdenes de cada `-ex`, en orden, y termina.

```
gdb -batch -ex run -ex backtrace ./programa
```

Con el programa del apartado 4, escribe la señal y la pila de llamadas, y termina (ejercicio 8). Así se ejecutan las comprobaciones de este capítulo. Y así está hecho todo el libro: las trazas de los visualizadores las graba un programa en Python que se ejecuta **dentro** de gdb, con su interfaz para Python, y que después de cada línea pregunta por la pila, el montón y las variables.

Para depurar programas propios, una última recomendación del manual de GCC: si `-O0` va lento, compila con **`-Og`** y `-g`, que optimiza solo lo que no estorba al depurador (capítulo 21).
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| El depurador | gdb (o lldb), con el programa compilado con `-g` | pdb, que viene con Python: `python3 -m pdb programa.py`, o `breakpoint()` donde quieras parar | gdb o lldb, compilando con `-g`; `rust-gdb` es gdb con lo necesario para enseñar los tipos de Rust |
| Ver una lista de 3 números | `print v` | `p v` | Con `rust-gdb`, `Vec(size=3) = {1, 2, 3}`; con gdb a secas, el `Vec` por dentro (puntero, capacidad, `len: 3`) |
| La pila de llamadas | `backtrace`: la llamada más reciente, arriba (`#0`) | `where`: la más reciente, abajo | `backtrace`, como en C |
| Un error grave | `SIGSEGV`: gdb para en la línea que falla | Una excepción: `python3 -m pdb` se para en la línea que la lanza, con las variables a mano | Un *panic* escribe el mensaje y la línea; con `RUST_BACKTRACE=1`, también la pila de llamadas |

Comprobado con gdb 15, Python 3.13 y Rust 1.97. En Python, `media([])` con `sum(notas) / len(notas)` lanza `ZeroDivisionError`, y pdb se queda en esa línea, con `notas` valiendo `[]`.
:::

## Conexiones

- El capítulo 20 dibujaba los marcos por dentro. `backtrace`, `frame`, `info frame` y `x/2ag $rbp` son la misma información, pedida a mano.
- El capítulo 19 avisó de que un error de memoria puede no notarse. Aquí, `notas[3]` borró `total` sin romper nada: solo `watch` lo encontró. El capítulo 23 trae herramientas que vigilan **todos** los accesos a la memoria a la vez.

## La grieta

gdb encuentra muy bien dónde se rompe un programa, y quién cambia una variable, cuando ya sabes qué variable vigilar. Pero un error de memoria que no rompe nada, como escribir en `notas[3]` o leer una variable sin valor, puede pasar mil veces sin que nadie lo vea. ¿Y si el programa mismo avisara en cuanto toca un byte que no es suyo? Es el capítulo 23, *Sanitizers y Valgrind*.

## Ejercicios

1. **¿Cuántas veces?** Con el programa del apartado 2, pon `break cuadrado`, `run` y dos `continue`. ¿Cuánto vale `x`? ¿Qué dice `info breakpoints`?

2. **`next` o `step`.** Con el programa del apartado 2, para en la línea 16 (`break 16`, `run`) y da `next`. ¿Qué escribe el programa y dónde se para gdb? Repite con `step`.

3. **Paréntesis.** Parado en la línea 8 del apartado 1, ¿qué dan `print (double) suma / 4` y `print (double) (suma / 4)`? ¿Por qué?

4. **Probar el arreglo sin compilar.** En el apartado 3, para en la línea 6 y da `set var max = t[0]` antes de `continue`. ¿Qué escribe el programa? ¿Qué cambiarías en el código?

5. **`display`.** Con el programa del apartado 2, `break 11`, `run`, `display s`, `display i` y dos `continue`. ¿Qué enseña gdb en cada parada?

6. **`start`.** Con el programa del apartado 1, da `start` y luego `next`. ¿En qué línea para `start`? ¿Por qué no en la 4?

::::{div}
:class: afondo
7. **Una vigilancia que caduca.** Con el programa del apartado 2, `break suma_cuadrados`, `run`, `watch s` y `continue` hasta que termine. ¿Qué valores va tomando `s`? ¿Qué pasa con la vigilancia cuando `suma_cuadrados` termina?

8. **Por lotes.** Ejecuta el programa del apartado 4 con `gdb -batch -ex run -ex backtrace ./programa`. ¿Qué escribe? ¿Con qué código de salida termina gdb?
::::

## Solucionario

1. `x` vale 3: es la tercera llamada a `cuadrado`. `info breakpoints` dice `breakpoint already hit 3 times`: la parada ha saltado tres veces, una con `run` y dos con `continue`.
2. Con `next`, gdb ejecuta la línea 16 entera: el programa escribe `14`, y gdb se para en la línea 17. Con `step`, entra en `suma_cuadrados (n=3)`, en la línea 9: lo primero que hace la línea 16 es llamar a `suma_cuadrados`, para tener el número que pasará a `printf`.
3. `8.25` y `8`. El cambio de tipo va antes que la división: en el primero, `(double) suma` es 33.0, y 33.0 / 4 es 8.25. En el segundo, los paréntesis hacen primero la división entera, 8, y luego la pasan a `double`.
4. Escribe `máxima = -1`. Con `set var`, gdb cambia el valor de `max` en la memoria antes de que empiece el bucle, y el programa sigue con él. El arreglo en el código es el mismo: `int max = t[0];`.
5. En cada parada, después de la línea, `1: s = 1` y `2: i = 2`, y luego `1: s = 5` y `2: i = 3`. `display` vuelve a enseñar las expresiones cada vez que el programa se para.
6. `start` pone una parada temporal en `main` y arranca el programa: para en la línea 3, `int main(void) {`, y lo dice, `Temporary breakpoint 1`. No para en la 4 porque `main` tiene un array, y GCC pone antes el canario del capítulo 7: esas instrucciones son de la línea 3. Compilado con `-fno-stack-protector`, sin canario, `start` para en la 4. `next` también llega a la 4.

::::{div}
:class: afondo
7. `s` toma 0, 1, 5 y 14 (el primer «valor viejo» son restos de la pila). Cuando `suma_cuadrados` termina, gdb escribe `Watchpoint 2 deleted because the program has left the block in which its expression is valid`: `s` es local, y fuera de su función ya no existe. gdb se para en la línea 16 de `main`, y el programa termina escribiendo `14`.
8. Escribe `Program received signal SIGSEGV, Segmentation fault`, la línea 20 de `ultimo` y la pila: `#0 … in ultimo (lista=0x0) at programa.c:20` y `#1 … in main () at programa.c:29`. gdb termina con el código 0: el programa se ha roto, pero las órdenes de gdb se han ejecutado sin error.
::::
