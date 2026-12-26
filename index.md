---
title: Mirar y ver · C
subtitle: cómo piensa tu código
---

Un libro para aprender C viendo cómo piensa cada programa: línea a línea y con la memoria a la vista. Es el octavo de la colección, después de los de Python, R, Julia, SageMath, Lean 4, MATLAB y SQL, y está hecho con el mismo método. Cada idea parte de una situación cotidiana, se construye con código y se comprueba visualizando la ejecución.

C es el lenguaje que está debajo de casi todo. Los intérpretes de Python y de R, PostgreSQL y el núcleo de Linux están escritos, en buena parte, en C. Y en C no hay nada que te esconda la memoria. Cada variable ocupa unos bytes en un sitio concreto, con una dirección. Un puntero es una dirección guardada en otra variable. Si pides memoria, tienes que devolverla. Por eso este libro enseña lo que los otros dejan detrás del telón: **la pila**, con un marco por cada llamada a una función, y **el montón**, con los bloques que pide el programa.

Todo el libro usa **GCC 15**, el compilador de C del proyecto GNU, con el C estándar más reciente, C23.

## Un libro, dos rutas

Como los programas del IB con su nivel medio y su nivel superior, este libro tiene **dos rutas** que conviven en las mismas páginas.

- La **ruta base** es la que sigue todo el mundo: la idea con un ejemplo hecho, el programa visualizado línea a línea y los ejercicios. Sirve para clase y para aprender solo.
- Los apartados **A fondo** llevan una cápsula negra. Cuentan qué hacen el compilador y el sistema por dentro, y cómo se trabaja con C como profesional. Se pueden saltar sin perder el hilo.

Elige aquí tu ruta. La elección se recuerda en todo el libro, y puedes cambiarla cuando quieras desde cualquier capítulo.

```{anywidget} ./widgets/rutas.mjs
{}
```

## Qué hay dentro

Veintisiete capítulos: cinco partes y dos proyectos al final, contar las palabras del *Quijote* entero y escribir tu propio `malloc`. Empieza por [Cómo leer este libro](capitulos/00-como-leer.md).

| Parte | Capítulos |
|---|---|
| I · Primeros pasos | [Compilar y ejecutar](capitulos/01-compilar.md) · [Variables y tipos: cada valor ocupa bytes](capitulos/02-variables.md) · [Expresiones y conversiones](capitulos/03-expresiones.md) · [Decidir y repetir](capitulos/04-decidir.md) · [Funciones y la pila](capitulos/05-funciones.md) |
| II · La memoria | [Direcciones y punteros](capitulos/06-punteros.md) · [Arrays y aritmética de punteros](capitulos/07-arrays.md) · [Cadenas: un cero al final](capitulos/08-cadenas.md) · [`struct`, `union` y cómo se colocan](capitulos/09-struct.md) · [`malloc`, `realloc` y `free`](capitulos/10-malloc.md) |
| III · Estructuras de datos | [Listas enlazadas](capitulos/11-listas.md) · [Pilas y colas](capitulos/12-pilas.md) · [Árboles binarios](capitulos/13-arboles.md) · [Tablas hash](capitulos/14-hash.md) · [Punteros a función: `qsort` y `bsearch`](capitulos/15-qsort.md) · [Archivos](capitulos/16-archivos.md) |
| IV · C por dentro | [Del código al ejecutable](capitulos/17-ejecutable.md) · [Bits y bytes](capitulos/18-bits.md) · [Comportamiento indefinido](capitulos/19-indefinido.md) · [La pila y el montón por dentro](capitulos/20-pila.md) · [Lo que hace el optimizador](capitulos/21-optimizador.md) |
| V · Trabajar como profesional | [Depurar con gdb](capitulos/22-gdb.md) · [Sanitizers y Valgrind](capitulos/23-sanitizers.md) · [Probar un programa en C](capitulos/24-pruebas.md) · [Rendimiento: la caché y medir](capitulos/25-rendimiento.md) |
| Proyectos | [Contar las palabras de un libro de dominio público](capitulos/26-palabras.md) · [Escribir tu propio `malloc`](capitulos/27-tu-malloc.md) |

Y el [Laboratorio](capitulos/laboratorio.md), para escribir tus propios programas y verlos pensar en el navegador, con un intérprete hecho para este libro y comprobado con GCC. Al compilar, te dice lo mismo que GCC y te lo explica en castellano.

:::{note} Cómo citar este libro
Chanes Espigares, A. (2026). *Mirar y ver · C · cómo piensa tu código* (versión 0.1.0). AC Institut. [https://doi.org/10.5281/zenodo.25641602](https://zenodo.org/records/25641602)

Esa versión está guardada en Zenodo y no cambia. Para recomendar el libro, usa [https://doi.org/10.5281/zenodo.25641600](https://zenodo.org/records/25641600), que lleva siempre a la última.
:::

:::{note} Licencia
Texto, diagramas y diseño: [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.es) © Antonio Chanes Espigares. Además, los programas de ejemplo del libro pueden copiarse, modificarse y compartirse libremente para aprender o enseñar.
:::
