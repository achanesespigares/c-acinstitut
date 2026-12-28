---
title: malloc, realloc y free
subtitle: Memoria que se pide y se devuelve
---

```{anywidget} ../widgets/rutas.mjs
{}
```

## Punto de partida

En un restaurante sin reserva, te sientas donde hay sitio y, al irte, la mesa queda libre sola. Con una cena de empresa es distinto: llamas, pides una mesa para doce y te dicen cuál es la tuya. Es tuya desde que la pides hasta que avisas de que la dejas, aunque pasen horas.

Si nunca avisas, la mesa se queda reservada para siempre, y nadie más se sienta. Y si vuelves cuando ya la has dejado, puede que te encuentres a otros cenando en ella.

## La pregunta

Las variables de la pila tienen un tamaño que se decide al escribir el programa, y desaparecen cuando acaba su función. ¿Cómo se guardan tantos datos como diga el usuario al ejecutar? ¿Y cómo se crea en una función algo que siga existiendo cuando la función ya ha terminado?

## La idea

Además de la pila, el programa tiene el **montón** (en inglés, *heap*): memoria que se pide mientras el programa trabaja y que dura hasta que se devuelve.

- `malloc(n)`, de `<stdlib.h>`, reserva `n` bytes en el montón y devuelve la dirección del primero. Es la mesa para doce. Si no hay sitio, devuelve `NULL`.
- `free(p)` devuelve ese bloque. Es avisar de que la dejas.

Entre los dos, el bloque es del programa, viva o no la función que lo pidió. Nadie lo libera solo: si el programa no llama a `free`, el bloque sigue reservado hasta que el programa termina.

## Construcción

### 1 · Pedir bytes al montón

:::{tip} Predice
¿Cuántos bytes pide la línea 5? ¿Dónde aparecen en el visualizador?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *notas = malloc(3 * sizeof(int));
    if (notas == NULL)
        return 1;
    notas[0] = 7;
    notas[1] = 9;
    notas[2] = 6;
    printf("%d %d %d\n", notas[0], notas[1], notas[2]);
    free(notas);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/10-malloc-1.json","config":{"etiqueta":"malloc","idea":"malloc reserva un bloque en el montón y devuelve su dirección. El bloque es del programa hasta que free lo devuelve.","titulo":"Un bloque en el montón"}}
```

`3 * sizeof(int)` son 12 bytes. En el visualizador, debajo de la pila, aparece la sección **Montón** con un bloque de 12 bytes, en una dirección que empieza por `0x5555…`, muy lejos de la pila, que está en `0x7fff…`. `notas` es la única variable de `main`: un puntero de 8 bytes, y su flecha lleva al bloque.

`malloc` no sabe para qué quieres los bytes: devuelve un `void *`, una dirección sin tipo, y C la convierte sola en `int *` al guardarla en `notas`. Desde ahí, `notas[0]`, `notas[1]` y `notas[2]` funcionan como en un array del capítulo 7.

La línea 6 mira si ha devuelto `NULL`. En un ordenador con memoria de sobra casi nunca pasa, pero si pasa y no lo miras, el programa escribe en la dirección 0, y el capítulo 6 ya enseñó cómo acaba eso.

La línea 12 devuelve el bloque: en el visualizador queda tachado, **liberado**. `notas` sigue guardando su dirección, pero ya no se puede usar.

### 2 · Tantos como diga el usuario

Ahora el tamaño lo decide quien ejecuta el programa, y el bloque lo crea una función.

:::{tip} Predice
El usuario escribe 4. `cuadrados` termina en la línea 10 y su marco desaparece. ¿Qué pasa con el bloque que ha pedido?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int *cuadrados(int n) {
    int *v = malloc(n * sizeof(int));
    if (v == NULL)
        return NULL;
    for (int i = 0; i < n; i++)
        v[i] = (i + 1) * (i + 1);
    return v;
}

int main(void) {
    int n;
    printf("¿Cuántos? ");
    if (scanf("%d", &n) != 1 || n <= 0)
        return 1;
    int *c = cuadrados(n);
    if (c == NULL)
        return 1;
    printf("El último es %d\n", c[n - 1]);
    free(c);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/10-malloc-2.json","config":{"etiqueta":"más allá de la función","idea":"Un bloque del montón no pertenece a ninguna función: sobrevive al marco que lo pidió, y su dirección se puede devolver.","titulo":"Un bloque que sobrevive"}}
```

`scanf("%d", &n)` lee un entero de lo que escribe el usuario y lo guarda en `n`, a través de su dirección. Devuelve cuántos datos ha leído: si no es 1, el usuario no ha escrito un número. En la terminal del visualizador, lo que teclea el usuario sale en amarillo.

`cuadrados` pide 16 bytes, 4 enteros, y los llena con 1, 4, 9 y 16. Al volver, su marco desaparece, y con él `v`. Pero el bloque no estaba en el marco: sigue en el montón, y su dirección ha viajado en el `return` hasta `c`.

Compara con la función `mala` del capítulo 6, que devolvía la dirección de una variable suya: al volver, esa dirección ya no era de nadie. Con `malloc` sí se puede, porque el bloque solo muere con `free`. Y ahí está el precio: alguien tiene que acordarse de llamarlo. Aquí lo hace `main`, en la línea 22.

### 3 · Crecer

`realloc(p, n)` cambia el tamaño del bloque al que apunta `p` y conserva lo que había dentro. Si detrás del bloque hay sitio libre, lo alarga donde está. Si no, reserva otro bloque, copia los bytes y libera el viejo.

:::{tip} Predice
`v` tiene sitio para 2 enteros, y justo detrás está el bloque de `otro`. ¿Dónde acaba `v` después de la línea 11?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *v = malloc(2 * sizeof(int));
    int *otro = malloc(sizeof(int));
    if (v == NULL || otro == NULL)
        return 1;
    v[0] = 10;
    v[1] = 20;
    int *nuevo = realloc(v, 8 * sizeof(int));
    if (nuevo == NULL)
        return 1;
    v = nuevo;
    v[7] = 80;
    printf("%d %d %d\n", v[0], v[1], v[7]);
    free(v);
    free(otro);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/10-malloc-3.json","config":{"etiqueta":"realloc","idea":"realloc agranda un bloque. Si no cabe donde está, lo copia a otro sitio y libera el viejo: la dirección cambia.","titulo":"Un bloque que se muda"}}
```

El bloque de `v` no puede crecer donde está, porque el de `otro` le corta el paso. `realloc` reserva uno nuevo de 32 bytes, copia el 10 y el 20 y libera el viejo, que queda tachado. En ese momento, `v` sigue apuntando al bloque viejo: su flecha dice «liberado». Por eso el resultado se guarda primero en `nuevo`, y la línea 14 lo pasa a `v`.

¿Por qué no `v = realloc(v, …)` directamente? Porque si `realloc` no encuentra sitio, devuelve `NULL` y deja el bloque viejo como estaba. Con `v = realloc(v, …)`, `v` pasaría a valer `NULL`, y la dirección del bloque viejo, con sus datos, se perdería.

Cualquier otro puntero que guardara la dirección vieja se queda apuntando a un bloque liberado. Después de un `realloc`, solo vale la dirección que devuelve.

### 4 · Bloques que nadie libera

:::{tip} Predice
`saluda` pide 16 bytes cada vez que se la llama, y no los devuelve. ¿Qué queda en el montón al acabar `main`?
:::

```c
#include <stdio.h>
#include <stdlib.h>

void saluda(const char *nombre) {
    char *texto = malloc(16);
    if (texto == NULL)
        return;
    snprintf(texto, 16, "Hola, %s", nombre);
    printf("%s\n", texto);
}

int main(void) {
    saluda("Ana");
    saluda("Biel");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/10-malloc-4.json","config":{"etiqueta":"fuga","idea":"Un bloque al que ya no apunta nadie sigue reservado, pero ya no se puede liberar: es una fuga de memoria.","titulo":"Dos bloques perdidos"}}
```

Mientras `saluda` trabaja, `texto` apunta a su bloque, y el visualizador enseña lo que guarda: `Hola, Ana`. Al volver, `texto` desaparece con el marco, y el bloque se queda sin nadie que sepa dónde está. El visualizador lo marca **perdido**. Ya solo son 16 bytes sin dueño: sin la dirección, nadie puede ni leerlos ni liberarlos.

Es una **fuga de memoria**. Al acabar el programa, el sistema recupera toda su memoria, así que aquí no pasa nada grave: dos bloques de 16 bytes. Pero un servidor que pierde un bloque por cada petición y lleva semanas encendido va gastando memoria hasta que el sistema lo para.

La regla es que cada `malloc` tenga su `free`, y que quede claro quién lo hace. Aquí bastaba con `free(texto);` al final de `saluda`.

### 5 · Un puntero colgante

Después de `free`, el puntero sigue guardando la dirección. Se llama **puntero colgante**, *dangling pointer*: señala un sitio que ya no es del programa.

:::{tip} Predice
`p` y `q` piden 4 bytes cada uno, en momentos distintos. ¿Qué escribe la línea 14, que lee `*p` después de liberarlo?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *p = malloc(sizeof(int));
    if (p == NULL)
        return 1;
    *p = 42;
    free(p);
    int *q = malloc(sizeof(int));
    if (q == NULL)
        return 1;
    *q = 5;
    printf("%d\n", *p);
    free(q);
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/10-malloc-5.json","config":{"etiqueta":"colgante","idea":"Un bloque liberado se puede volver a reservar. Un puntero que se quedó con su dirección ve los datos del dueño nuevo.","titulo":"Leer lo que ya no es tuyo"}}
```

Escribe `5`, no `42`. Cuando `q` pide 4 bytes, el montón le da el mismo sitio que acaba de liberar `p`: la misma dirección. Ahora `p` y `q` señalan el mismo bloque, y `*q = 5` cambia lo que se lee por `p`. Es la mesa a la que vuelves cuando ya hay otros cenando.

Aquí sale un número tranquilo, pero en un programa grande el dueño nuevo puede ser cualquier cosa: otra ficha, un texto, los datos internos del propio montón. Escribir por un puntero colgante estropea datos que no tienen nada que ver, y el fallo aparece mucho después, lejos de la línea que tiene la culpa.

GCC lo ve venir esta vez: `pointer 'p' may be used after 'free'`, que `p` puede usarse después de `free`. Pero solo avisa cuando el `free` y el uso están cerca, en la misma función. La costumbre que protege es poner el puntero a `NULL` justo después de liberarlo: `free(p); p = NULL;`. Así, un uso posterior para el programa con `SIGSEGV` en lugar de leer basura en silencio.

::::{div}
:class: afondo
### 6 · Liberar dos veces

¿Y si se devuelve dos veces la misma mesa?

:::{tip} Predice
¿Llega el programa a escribir `Liberado dos veces`?
:::

```c
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *p = malloc(sizeof(int));
    if (p == NULL)
        return 1;
    *p = 42;
    free(p);
    printf("Liberado una vez\n");
    free(p);
    printf("Liberado dos veces\n");
    return 0;
}
```

```{anywidget} ../widgets/traza-c.mjs
{"archivo":"datos/trazas/10-malloc-6.json","config":{"etiqueta":"doble free","idea":"Liberar dos veces el mismo bloque estropea las listas internas del montón. La biblioteca de C lo detecta y para el programa.","titulo":"El mismo free dos veces"}}
```

No llega. El montón guarda los bloques libres en listas, y un bloque que entra dos veces en la misma lista lo deja todo enredado: dos `malloc` seguidos podrían recibir la misma dirección. La biblioteca de C de Linux, glibc, comprueba este caso y para el programa: escribe `free(): double free detected in tcache 2` y se aborta con `SIGABRT`. `tcache` es el nombre de una de esas listas.

No siempre lo detecta. Para cazar estos errores, y los punteros colgantes, y las fugas, está **AddressSanitizer**, el mismo del capítulo 7. Compilado con `-fsanitize=address`, el programa del apartado 5 se para en la línea 14 con `heap-use-after-free`: lectura de 4 bytes de un bloque ya liberado. Y el del apartado 4, al acabar, informa de la fuga: `32 byte(s) leaked in 2 allocation(s)`, 32 bytes perdidos en 2 bloques, con la línea de cada `malloc`. El capítulo 23 lo usa a fondo.
::::

:::{admonition} La misma idea en tres lenguajes
:class: seealso
| | C | Python | Rust |
|---|---|---|---|
| Pedir memoria | `malloc(n)` | Al crear cualquier objeto, sin pedirla | `Box::new(x)`, `Vec::new()` |
| Devolverla | `free(p)`, a mano | Sola, cuando nadie usa el objeto | Sola, cuando su dueño sale de su bloque |
| Crecer | `realloc` | `lista.append(x)` | `v.push(x)` |
| Usar después de liberar | Compila, y lee lo que haya | No puede pasar | No compila |
| Olvidar liberar | Una fuga | No puede pasar con objetos sueltos | Solo si se pide, con `Box::leak`, o si dos `Rc`, punteros con contador, se apuntan entre sí |

Comprobado con GCC 15.2, Python 3.13 y Rust 1.97. En Python, un objeto que ya no tiene nombres que lo señalen se libera en ese momento. En Rust, `drop(b)` libera la caja, y usar `b` después es el error `E0382`: el compilador lleva la cuenta que en C lleva el programador.
:::

## Conexiones

- El [capítulo 21 del libro de Julia](https://julia.antonychanes.com/capitulos/memoria) mira la memoria desde arriba: cuándo dos nombres son el mismo objeto y cuándo hay copia.
- El proyecto del capítulo 27 escribe un `malloc` propio: un montón con su lista de bloques libres, como el `tcache` de glibc.

## La grieta

`realloc` hace crecer una fila, pero para añadir un dato en medio hay que mover todos los de detrás, y cuando el bloque se muda se copia entero. ¿Y si cada dato tuviera su propio bloquecito y guardara la dirección del siguiente? Añadir en cualquier sitio sería cambiar dos flechas. Es la parte III, y empieza en el capítulo 11: listas enlazadas.

## Ejercicios

1. **Contar bytes.** ¿Cuántos bytes pide `malloc(10 * sizeof(double))`? ¿Y `malloc(10 * sizeof(struct alumno))`, con la ficha de 24 bytes del capítulo 9?

2. **Empezar en cero.** `calloc(n, tam)` reserva `n` elementos de `tam` bytes y los pone a 0. Pide con `calloc` 5 enteros y escríbelos.

3. **Copiar una cadena.** Escribe `char *copia(const char *s)`, que reserve el sitio justo con `malloc` y copie `s` en él. ¿Por qué hay que pedir `strlen(s) + 1` bytes?

4. **El `return` que pierde.** En el programa del apartado 3, si `realloc` devuelve `NULL`, la línea 13 hace `return 1`. ¿Qué bloques quedan sin liberar? ¿Cómo lo arreglarías?

5. **Liberar nada.** ¿Qué hace `free(NULL)`? Pruébalo.

6. **Una fuga en un bucle.** Un bucle de 1000 vueltas hace `malloc(100)` en cada vuelta y nunca llama a `free`. ¿Cuántos bytes ha pedido y no ha devuelto al acabar?

::::{div}
:class: afondo
7. **La fuga, con AddressSanitizer.** Compila el programa del apartado 4 con `gcc -fsanitize=address -g` y ejecútalo. ¿Qué dice al final? Añade el `free` que falta y vuelve a probar.

8. **El colgante, con AddressSanitizer.** Compila igual el programa del apartado 5. ¿En qué línea se para, y qué dice que ha pasado? ¿Escribe el `5`?
::::

## Solucionario

1. 80 bytes: un `double` ocupa 8. Y 240, diez fichas de 24.
2. `int *v = calloc(5, sizeof(int));` y un bucle con `printf("%d ", v[i]);` escribe `0 0 0 0 0`. Con `malloc`, el contenido no está garantizado: hay que darle valor antes de leerlo. Al final, `free(v);`.
3. `char *copia(const char *s) { char *c = malloc(strlen(s) + 1); if (c != NULL) strcpy(c, s); return c; }`. `strlen` no cuenta el cero final, y `strcpy` lo copia: sin el `+ 1`, el cero se escribiría fuera del bloque. Quien llama a `copia` tiene que liberar lo que devuelve.
4. Quedan dos: el de `v`, que `realloc` deja como estaba cuando falla, y el de `otro`. Arreglo: `if (nuevo == NULL) { free(v); free(otro); return 1; }`. Al acabar el programa, el sistema recuperaría la memoria igualmente, pero en una función que no sea `main` sería una fuga de verdad.
5. Nada: el estándar de C dice que `free(NULL)` no hace nada. Por eso, después de `free(p); p = NULL;`, un segundo `free(p)` ya no hace daño.
6. 100 000 bytes, mil bloques de 100. Y el montón gasta algo más por bloque, para su propia contabilidad.

::::{div}
:class: afondo
7. Al acabar el programa, LeakSanitizer, la parte de AddressSanitizer que busca fugas, escribe dos `Direct leak of 16 byte(s) in 1 object(s)`, una por cada llamada, y el resumen `SUMMARY: AddressSanitizer: 32 byte(s) leaked in 2 allocation(s)`. Con `free(texto);` al final de `saluda`, no dice nada.
8. Se para en la línea 14, con `ERROR: AddressSanitizer: heap-use-after-free` y `READ of size 4`: lee 4 bytes de un bloque liberado. Enseña dónde se liberó (`freed by thread T0 here`) y dónde se reservó (`previously allocated by thread T0 here`). No llega a escribir el `5`: AddressSanitizer no reutiliza enseguida los bloques liberados, precisamente para que estos errores se vean.
::::
