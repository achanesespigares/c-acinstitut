---
title: Cómo leer este libro
---

Cada capítulo sigue el mismo recorrido, el del método genético-constructivo:

1. Un **punto de partida** cotidiano.
2. La **pregunta** que lo generaliza.
3. La **idea** mínima que lo sostiene.
4. La **construcción** con código.
5. Las **conexiones** con otros temas.
6. Una **grieta**: algo que el capítulo deja abierto y que lleva al siguiente.

## Las dos rutas

Lo que no es imprescindible va en apartados marcados **A fondo**, con su cápsula negra y un filete a la izquierda. Si sigues la ruta base, puedes ocultarlos con el interruptor que hay al principio de cada capítulo. Así lo que lees nunca da un salto.

```{anywidget} ../widgets/rutas.mjs
{}
```

:::{div}
:class: afondo
Esto es un apartado «A fondo». Si eliges la ruta base, desaparece de la página.
:::

## Los visualizadores

Debajo de los programas clave hay un visualizador. Así se usa:

- **Paso ▶** avanza una línea; **◀** vuelve atrás; **Reproducir** avanza solo.
- En el **programa**, la flecha marca la línea que se va a ejecutar. Todavía no se ha ejecutado: lo que ves en la memoria es lo que hay justo antes.
- La **memoria** tiene dos partes. La **pila** tiene un **marco** por cada función que está en marcha, con sus variables. El de arriba es el de la función que se está ejecutando; los de debajo esperan a que esa termine. El **montón** tiene los bloques de memoria que el programa ha pedido.
- Cada variable lleva su **tipo**, su **valor**, su **dirección** (dónde está) y sus **bytes**, tal como están en la memoria. Una variable que todavía no se ha declarado sale en gris: ya tiene su sitio, pero lo que hay en él son restos de antes. Si una variable guarda una dirección, una flecha dice a qué apunta.
- La **terminal** enseña la orden con la que se compila el programa, lo que dice GCC y lo que escribe el programa. Es lo que verás en tu ordenador.
- Debajo del programa, una frase cuenta lo que ha cambiado en cada paso.

## Comprobado con GCC

Todo el código del libro se ha compilado con **GCC 15** en Linux (Ubuntu 24.04, en un procesador x86-64) y se ha ejecutado de verdad. Cada vez que el libro cambia, GitHub instala GCC y gdb, el depurador de GNU, y vuelve a compilar y ejecutar todos los programas. gdb para el programa después de cada línea y copia la pila, el montón y lo que ha escrito. Los visualizadores no calculan nada: solo cuentan lo que ha visto gdb. Las direcciones y los bytes son los de esa ejecución. En tu ordenador serán otros, pero la historia es la misma.

## La misma idea en tres lenguajes

En algunos capítulos hay un recuadro con el mismo problema resuelto en C, en Python y en Rust. Python es el lenguaje que esconde la memoria. Rust es el lenguaje que la deja a la vista, como C, pero vigila desde el compilador que no la uses mal. Sirve para ver qué es propio de C y qué decisiones toma cada lenguaje.

## Tus propios programas

En el [Laboratorio](laboratorio.md) puedes ejecutar los programas del libro, cambiarlos o escribir los tuyos, y verlos con el mismo visualizador, sin instalar nada. Al compilar dice lo mismo que GCC, y explica en castellano cada error y cada aviso.
