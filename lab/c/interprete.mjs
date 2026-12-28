// interprete.mjs · el laboratorio del libro: un intérprete del C del libro que da la misma traza que gdb.
//
// Lee el programa con tree-sitter-c, lo ejecuta sobre una memoria de bytes de verdad (la pila, .rodata,
// las globales y el montón, en las mismas direcciones que el programa compilado con GCC 15 en x86-64) y,
// en cada paso, guarda lo mismo que herramientas/rastro_gdb.py: la línea, la pila con sus variables y sus
// bytes, lo que ha escrito el programa y lo que devuelve cada función. Lo que no sabe hacer lanza
// NoSoportado: nunca se inventa un resultado.

import { Parser, Language } from "../vendor/web-tree-sitter.mjs";
import { T, TYPEDEFS, tipoDePalabras, puntero, array, funcion, esEntero, esAritmetico, clase, promueve, comun } from "./tipos.mjs";
import { preprocesa } from "./preproceso.mjs";
import * as N from "./numeros.mjs";
import { Monton } from "./monton.mjs";
import { Archivos } from "./archivos.mjs";
import { avisos, escribe } from "./avisos.mjs";
import { DECLARADOS, VARIABLES, OTROS } from "./glibc.mjs";

export class NoSoportado extends Error { constructor(que, linea) { super(que); this.linea = linea; } }
class Senal extends Error { constructor(senal, extra) { super(senal); this.senal = senal; this.extra = extra; } }
class ErrorCompila extends Error {
  constructor(texto, linea, col, extra = {}) { super(texto); this.linea = linea; this.col = col; Object.assign(this, extra); }
}
class ErrorEnlace extends Error { constructor(nombre, linea, desde) { super(nombre); this.linea = linea; this.desde = desde; } }
class Cortado extends Error {}
class ErrorEjecucion extends NoSoportado {}
class Salto { constructor(tipo, valor) { this.tipo = tipo; this.valor = valor; } }   // break, continue, return
class Salida { constructor(codigo) { this.codigo = codigo; } }                         // exit()

let parser = null;
export async function prepara(rutaVendor) {
  if (parser) return;
  await Parser.init();
  const C = await Language.load(rutaVendor + "tree-sitter-c.wasm");
  parser = new Parser();
  parser.setLanguage(C);
}

// ── direcciones del programa de verdad (GCC 15, glibc 2.39, sin aleatorización, entorno vacío) ─────────
const MARCO_MAIN = 0x7fffffffecd0;
const PILA_BASE = 0x7ffffff00000, PILA_FIN = 0x7ffffffff000;
const RODATA = 0x555555556000;
const TEXTO = 0x555555555100;
const DATOS = 0x555555558000;
// FILE de <stdio.h>: gdb lo ve como un struct de 216 bytes (struct _IO_FILE); el programa no mira dentro
const TIPO_FILE = { k: "struct", union: false, nombre: "FILE", tam: 216, align: 8, completo: true, campos: [] };
// stdin, stdout y stderr: viven en la biblioteca de C; direcciones internas (no se guardan en variables)
const STD = { stdin: 0x7ffff7f00000, stdout: 0x7ffff7f00100, stderr: 0x7ffff7f00200 };
const STD_DE = new Map(Object.entries(STD).map(([k, v]) => [v, k]));
const ERRORES = { 2: "No such file or directory", 13: "Permission denied", 22: "Invalid argument", 0: "Success" };       // .data (con data_start y __dso_handle de crt delante) y, detrás, .bss       // direcciones internas de las funciones (las de verdad no se saben)
const MAX_PASOS = 2000;
const CANARIO = Uint8Array.from([0x00, 0x5c, 0x3a, 0x91, 0x27, 0xe4, 0x6b, 0xd8]);   // el de verdad es aleatorio; su primer byte, siempre 0

// Las funciones de la biblioteca que sabe hacer, y el archivo que las declara
const BIBLIOTECA = {
  printf: "stdio.h", puts: "stdio.h", putchar: "stdio.h",
  abs: "stdlib.h", labs: "stdlib.h", exit: "stdlib.h",
  sqrt: "math.h", pow: "math.h", fabs: "math.h", floor: "math.h", ceil: "math.h", round: "math.h",
  strlen: "string.h",
};
// Las demás funciones de la biblioteca estándar que usa el libro: se sabe dónde se declaran
// (para dar el mismo error que GCC si falta el #include), aunque el intérprete aún no las haga
const DECLARADAS = {
  "stdio.h": "fprintf sprintf snprintf scanf fscanf sscanf getchar fgets fputs fputc fgetc getc putc fopen fclose fread fwrite fseek ftell rewind fflush perror remove rename feof ferror clearerr setvbuf tmpfile ungetc vprintf vfprintf vsnprintf",
  "stdlib.h": "malloc calloc realloc free atoi atol atoll atof strtol strtoul strtoll strtoull strtod strtof qsort bsearch rand srand abort atexit getenv system div ldiv llabs aligned_alloc",
  "string.h": "strcpy strncpy strcat strncat strcmp strncmp strchr strrchr strstr strtok strdup strndup memcpy memmove memset memcmp memchr strspn strcspn strpbrk strerror",
  "ctype.h": "isalpha isdigit isalnum isspace isupper islower ispunct isprint isxdigit iscntrl isgraph toupper tolower",
  "math.h": "sin cos tan asin acos atan atan2 exp log log10 log2 fmod hypot cbrt trunc sinf cosf sqrtf powf fabsf expf logf isnan isinf fmax fmin",
  "time.h": "time clock difftime localtime gmtime strftime mktime",
  "assert.h": "assert", "stddef.h": "offsetof", "stdckdint.h": "ckd_add ckd_sub ckd_mul", "setjmp.h": "setjmp longjmp", "signal.h": "signal raise",
};
for (const [h, fs] of Object.entries(DECLARADAS)) for (const f of fs.split(" ")) if (!BIBLIOTECA[f]) BIBLIOTECA[f] = h;
// las cabeceras de las que el laboratorio sabe todas las funciones (de las demás, solo algunas)
const CONOCIDAS = new Set(["stdio.h", "stdlib.h", "string.h", "ctype.h", "math.h", "stdbool.h", "stddef.h", "limits.h", "stdint.h", "stdckdint.h", "assert.h"]);
// las funciones de la biblioteca que devuelven int (las demás, en TIPO_DEVUELTO)
const DEVUELVE_INT = new Set(("printf fprintf sprintf snprintf scanf fscanf sscanf puts putchar getchar fgetc getc fputc putc fputs fclose fflush " +
  "feof ferror fseek remove rename ungetc abs atoi strcmp strncmp memcmp rand isalpha isdigit isalnum isspace isupper islower ispunct isprint " +
  "isxdigit iscntrl isgraph toupper tolower").split(" "));
const HECHAS = new Set(("malloc calloc realloc free printf puts putchar abs labs exit sqrt pow fabs floor ceil round strlen strcpy strcat strncpy strcmp strncmp strchr strrchr " +
  "memcpy memmove memset qsort bsearch strdup strndup fopen fclose fprintf fputs fputc putc fgets fgetc getc getchar ungetc fscanf scanf sscanf fwrite fread fseek ftell rewind feof ferror fflush perror sprintf snprintf isdigit isalpha isalnum isspace isupper islower ispunct isxdigit isprint iscntrl isgraph toupper tolower atoi atol").split(" "));

const TIPO_DEVUELTO = {
  labs: T.long, atol: T.long, strlen: TYPEDEFS.size_t, sqrt: T.double, pow: T.double, fabs: T.double, floor: T.double, ceil: T.double, round: T.double,
  strcpy: puntero(T.char), strcat: puntero(T.char), strncpy: puntero(T.char), strchr: puntero(T.char), strrchr: puntero(T.char),
  memcpy: puntero(T.void), memmove: puntero(T.void), memset: puntero(T.void), bsearch: puntero(T.void), qsort: T.void,
  strdup: puntero(T.char), strndup: puntero(T.char), strerror: puntero(T.char), strstr: puntero(T.char), strtok: puntero(T.char),
  atof: T.double, strtol: T.long, strtoul: T["unsigned long"], strtod: T.double, labs: T.long, fgets: puntero(T.char), fopen: puntero(TIPO_FILE),
  fread: TYPEDEFS.size_t, fwrite: TYPEDEFS.size_t, ftell: T.long, rewind: T.void, perror: T.void,
  malloc: puntero(T.void), calloc: puntero(T.void), realloc: puntero(T.void), free: T.void,
};

const CABECERAS = {
  "stdio.h": ["NULL", "EOF", "SEEK_SET", "SEEK_CUR", "SEEK_END", "BUFSIZ"], "stdlib.h": ["NULL", "EXIT_SUCCESS", "EXIT_FAILURE"], "stddef.h": ["NULL"],
  "string.h": ["NULL"], "limits.h": [], "stdbool.h": [], "math.h": [], "stdint.h": [], "stdckdint.h": [],
};
const MACROS_DE = {
  NULL: "((void *)0)", EOF: "(-1)", SEEK_SET: "0", SEEK_CUR: "1", SEEK_END: "2", BUFSIZ: "8192", EXIT_SUCCESS: "0", EXIT_FAILURE: "1",
  INT_MAX: "2147483647", INT_MIN: "(-2147483647 - 1)", UINT_MAX: "4294967295U", CHAR_MAX: "127", CHAR_MIN: "(-128)",
  SCHAR_MAX: "127", SCHAR_MIN: "(-128)", UCHAR_MAX: "255", SHRT_MAX: "32767", SHRT_MIN: "(-32767 - 1)", USHRT_MAX: "65535",
  LONG_MAX: "9223372036854775807L", LONG_MIN: "(-9223372036854775807L - 1L)", ULONG_MAX: "18446744073709551615UL",
  LLONG_MAX: "9223372036854775807LL", LLONG_MIN: "(-9223372036854775807LL - 1LL)", CHAR_BIT: "8",
  SIZE_MAX: "18446744073709551615UL",
};
const MACROS_CABECERA = { "limits.h": ["INT_MAX", "INT_MIN", "UINT_MAX", "CHAR_MAX", "CHAR_MIN", "SCHAR_MAX", "SCHAR_MIN", "UCHAR_MAX", "SHRT_MAX", "SHRT_MIN", "USHRT_MAX", "LONG_MAX", "LONG_MIN", "ULONG_MAX", "LLONG_MAX", "LLONG_MIN", "CHAR_BIT"], "stdint.h": ["SIZE_MAX"] };

const utf8 = new TextEncoder();
const hex = b => Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
const linea = n => n.startPosition.row + 1;

// ── la memoria: regiones de bytes con su dirección ────────────────────────────────────────────────────
class Memoria {
  constructor() { this.regiones = []; }
  region(base, tam, nombre, soloLectura = false) {
    const r = { base, tam, b: new Uint8Array(tam), nombre, soloLectura, def: new Uint8Array(tam).fill(1) };
    r.dv = new DataView(r.b.buffer);
    this.regiones.push(r);
    return r;
  }
  busca(dir, n, escribir = false) {
    for (const r of this.regiones)
      if (dir >= r.base && dir + n <= r.base + r.tam) {
        if (escribir && r.soloLectura) throw new Senal("SIGSEGV");
        return r;
      }
    throw new Senal("SIGSEGV");
  }
  lee(dir, n) { const r = this.busca(dir, n); return r.b.slice(dir - r.base, dir - r.base + n); }
  escribe(dir, bytes) { const r = this.busca(dir, bytes.length, true); r.b.set(bytes, dir - r.base); r.def.fill(1, dir - r.base, dir - r.base + bytes.length); }
  leeDef(dir, n) { const r = this.busca(dir, n); return r.def.slice(dir - r.base, dir - r.base + n); }
  copia(dir, bytes, def) { const r = this.busca(dir, bytes.length, true); r.b.set(bytes, dir - r.base); r.def.set(def, dir - r.base); }
  // bytes que el programa aún no ha escrito (en la pila de verdad hay restos de antes)
  olvida(dir, n) { const r = this.busca(dir, n); r.def.fill(0, dir - r.base, dir - r.base + n); }
  // los 8 bytes de un puntero a una función: el programa los ha escrito, pero el laboratorio no sabe su
  // valor de verdad (la dirección de la función depende del código máquina, que no genera): def = 2
  marcaFuncion(dir) { const r = this.busca(dir, 8); r.def.fill(2, dir - r.base, dir - r.base + 8); }
  definido(dir, n) { const r = this.busca(dir, n); for (let i = dir - r.base; i < dir - r.base + n; i++) if (!r.def[i]) return false; return true; }
  leeValor(dir, t) {
    const r = this.busca(dir, t.tam), o = dir - r.base, dv = r.dv;
    if (t.k === "real") return t.tam === 4 ? dv.getFloat32(o, true) : dv.getFloat64(o, true);
    if (t.k === "ptr") return dv.getBigUint64(o, true);
    if (t.k === "bool") return BigInt(dv.getUint8(o));
    if (t.k === "ent") {
      switch (t.tam) {
        case 1: return BigInt(t.sig ? dv.getInt8(o) : dv.getUint8(o));
        case 2: return BigInt(t.sig ? dv.getInt16(o, true) : dv.getUint16(o, true));
        case 4: return BigInt(t.sig ? dv.getInt32(o, true) : dv.getUint32(o, true));
        case 8: return t.sig ? dv.getBigInt64(o, true) : dv.getBigUint64(o, true);
      }
    }
    throw new NoSoportado("leer un valor de tipo " + t.nombre);
  }
  escribeValor(dir, t, v) {
    const r = this.busca(dir, t.tam, true), o = dir - r.base, dv = r.dv;
    r.def.fill(1, o, o + t.tam);
    if (t.k === "real") { if (t.tam === 4) dv.setFloat32(o, v, true); else dv.setFloat64(o, v, true); return; }
    if (t.k === "ptr") { dv.setBigUint64(o, BigInt.asUintN(64, v), true); return; }
    if (t.k === "bool") { dv.setUint8(o, v ? 1 : 0); return; }
    if (t.k === "ent") {
      const x = BigInt.asUintN(t.tam * 8, v);
      switch (t.tam) {
        case 1: dv.setUint8(o, Number(x)); return;
        case 2: dv.setUint16(o, Number(x), true); return;
        case 4: dv.setUint32(o, Number(x), true); return;
        case 8: dv.setBigUint64(o, x, true); return;
      }
    }
    throw new NoSoportado("escribir un valor de tipo " + t.nombre);
  }
  cadena(dir, max = 1 << 20) {
    const bytes = [];
    for (let i = 0; i < max; i++) { const c = this.lee(dir + i, 1)[0]; if (c === 0) break; bytes.push(c); }
    return Uint8Array.from(bytes);
  }
}

// Convierte un valor (BigInt o Number) al tipo t
function convierte(v, de, a) {
  if (a.k === "void") return 0n;
  if (a.k === "real") {
    const x = typeof v === "bigint" ? Number(v) : v;
    return a.tam === 4 ? Math.fround(x) : x;
  }
  if (a.k === "bool") return (typeof v === "bigint" ? v !== 0n : v !== 0) ? 1n : 0n;
  let n;
  if (typeof v === "bigint") n = v;
  else {
    if (!Number.isFinite(v)) n = a.sig ? -(1n << BigInt(a.tam * 8 - 1)) : 0n;   // como hace x86 (cvttsd2si)
    else n = BigInt(Math.trunc(v));
  }
  if (a.k === "ptr") return BigInt.asUintN(64, n);
  if (a.k === "ent") return a.sig ? BigInt.asIntN(a.tam * 8, n) : BigInt.asUintN(a.tam * 8, n);
  throw new NoSoportado("convertir a " + a.nombre);
}
const valor = (t, v) => ({ t, v });
// const: gdb lo escribe en el nombre del tipo («const char»); para calcular no cuenta
// const delante, salvo en un puntero, que lo lleva detrás (char * const), como lo escribe gdb
const conConst = t => (t.constante ? t : Object.assign(Object.create(t), { nombre: t.k === "ptr" ? t.nombre + " const" : "const " + t.nombre, constante: true, sinConst: t }));
const conNombre = (t, nombre) => Object.assign(Object.create(t), { nombre, base: t.nombre });
const esAgregado = t => ["arr", "struct"].includes(sinConst(t).k);
const sinConst = t => (t.constante ? t.sinConst : t);
// el tipo de los elementos de un array, quitando todas sus dimensiones (char m[2][4] → char)
const elementoFinal = t => (sinConst(t).k === "arr" ? elementoFinal(sinConst(t).de) : sinConst(t));
// ¿está dentro de otra && o || (quizá entre paréntesis)? entonces no es el principio de la cadena
const enLogica = n => { let p = n.parent; while (p && p.type === "parenthesized_expression") p = p.parent;
  return !!p && p.type === "binary_expression" && ["&&", "||"].includes(p.childForFieldName("operator").type); };
const esStatic = d => d.children.some(c => c.type === "storage_class_specifier" && c.text === "static");
const esCharDe1 = t => t.k === "ent" && t.tam === 1;
const verdad = x => (typeof x.v === "bigint" ? x.v !== 0n : x.v !== 0);

// Solo compilar: lo que dice GCC (errores y avisos), sin ejecutar el programa
export function compila(codigo) {
  const pre = preprocesa(codigo, {});
  for (const h of pre.incluidos) for (const m of [...(CABECERAS[h.nombre] || []), ...(MACROS_CABECERA[h.nombre] || [])])
    if (!pre.macros.has(m)) pre.macros.set(m, { cuerpo: MACROS_DE[m] });
  const texto = preprocesa(codigo, Object.fromEntries([...pre.macros].filter(([k, v]) => !v.linea).map(([k, v]) => [k, v.cuerpo]))).texto;
  const arbol = parser.parse(texto);
  const prog = new Programa(arbol, texto, pre.incluidos.map(h => h.nombre), {});
  prog.codigoOriginal = codigo;
  try {
    prog.analiza();
  } catch (e) {
    if (e instanceof ErrorCompila) return { ok: false, mensajes: e.errores ? mensajesGcc(prog, arbol, codigo, texto, e.errores) : mensajeGcc(codigo, e) };
    if (e instanceof ErrorEnlace) return { ok: false, mensajes: "" };
    throw e;
  }
  return { ok: true, mensajes: mensajesGcc(prog, arbol, codigo, texto) };
}

// ── el intérprete ─────────────────────────────────────────────────────────────────────────────────────
export function ejecuta(codigo, opciones = {}) {
  const traza = {
    codigo,
    compilacion: { orden: "gcc -Wall -Wextra -g -O0 programa.c -o programa", mensajes: "", ok: true },
  };
  if (opciones.entrada) traza.entrada = opciones.entrada;   // lo que «escribe el usuario»: el visualizador lo enseña
  const pre = preprocesa(codigo, {});
  for (const h of pre.incluidos) for (const m of [...(CABECERAS[h.nombre] || []), ...(MACROS_CABECERA[h.nombre] || [])])
    if (!pre.macros.has(m)) pre.macros.set(m, { cuerpo: MACROS_DE[m] });
  const texto = preprocesa(codigo, Object.fromEntries([...pre.macros].filter(([k, v]) => !v.linea).map(([k, v]) => [k, v.cuerpo]))).texto;
  const arbol = parser.parse(texto);
  let prog = null, alinea = 1;
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    prog = new Programa(arbol, texto, pre.incluidos.map(h => h.nombre), { ...opciones, alineaRodata: alinea });
    prog.codigoOriginal = codigo;
    try {
      prog.analiza();
    } catch (e) {
      if (e instanceof ErrorCompila) {
        traza.compilacion.ok = false;
        traza.compilacion.mensajes = e.errores ? mensajesGcc(prog, arbol, codigo, texto, e.errores) : mensajeGcc(codigo, e);
        return traza;
      }
      if (e instanceof ErrorEnlace) {   // compila, pero el enlazador no encuentra la función
        traza.compilacion.ok = false;
        // el objeto temporal y el sitio exacto dentro del código máquina no se saben: GCC los cambia en cada compilación
        traza.compilacion.mensajes = `/usr/bin/ld: /tmp/ccXXXXXX.o: in function \`${e.desde}':\n/tmp/mirar-y-ver-c/programa.c:${e.linea}:(.text+0x…): undefined reference to \`${e.message}'\ncollect2: error: ld returned 1 exit status\n`;
        return traza;
      }
      throw e;
    }
    var r = prog.corre();
    // las constantes de coma flotante van al final de .rodata, pero alinean su principio: si el
    // programa ha usado alguna, los textos empiezan más allá; se ejecuta otra vez con la alineación buena
    if (prog.alineaNecesaria <= alinea) break;
    alinea = prog.alineaNecesaria;
  }
  traza.compilacion.mensajes = mensajesGcc(prog, arbol, codigo, texto);
  Object.assign(traza, r);
  const avisosLab = prog.avisosLab();
  if (avisosLab.length) traza.avisos = avisosLab;
  return traza;
}

class Programa {
  constructor(arbol, texto, incluidos, opciones) {
    this.arbol = arbol;
    this.texto = texto;
    this.incluidos = new Set(incluidos);
    this.opciones = opciones;
    this.mem = new Memoria();
    this.funciones = new Map();       // nombre → { nodo, tipo, declaradaEn }
    this.structs = new Map();         // «struct nodo» → su tipo (el mismo objeto, aunque se complete después)
    this.typedefs = new Map();        // Alumno → su tipo, con ese nombre
    this.enumeradores = new Map();    // ROJO → su valor
    this.declaradas = new Map();      // nombre → índice donde se declara (para la declaración implícita)
    this.globalesPorNombre = new Map(); // las globales (fuera de las funciones), por nombre
    this.funcionEn = new Map();       // dirección interna → función (para los punteros a función)
    this.dirFuncion = new Map();
    this.avisos = [];
    this.literales = new Map();       // texto (bytes en hex) → dirección en .rodata
    this.marcos = [];
    this.pasos = [];
    this.salida = [];
    this.escrito = 0;
    this.decoder = new TextDecoder("utf-8");
    this.vuelve = null;
    this.ultimaParada = null;
    this.heap = null;                 // el montón, en cuanto se pide memoria
    this.bloques = new Map();         // dirección → { tam, vivo, orden }, como rastro_gdb.py
    this.eventosMonton = [];
    this.archivos = new Archivos({
      malloc: n => this.monton().malloc(n), free: p => this.monton().free(p),
      salida: b => this.escribe(b), NoSoportado, Senal,
    }, opciones.archivos || [], opciones.entrada || "");
  }

  monton() {
    if (!this.heap) this.heap = new Monton(this.mem, NoSoportado, msg => { this.escribe(utf8.encode(msg + "\n")); throw new Senal("SIGABRT", { sinLinea: true }); });
    return this.heap;
  }

  // ── antes de ejecutar: errores de compilación, funciones, literales ──
  analiza() {
    const raiz = this.arbol.rootNode;
    const malo = buscaError(raiz);
    // si solo faltan cosas (un ';', un ')'), GCC lo dice y sigue leyendo: da también los demás errores
    this.erroresSintaxis = [];
    this.saltados = [];
    if (malo && soloFaltan(raiz)) {
      for (const f of faltan(raiz)) {
        const ant = anterior(f), sig = siguienteHoja(raiz, f.endIndex);
        // al final de una declaración, GCC espera ',' o ';', señala lo que viene detrás y se salta hasta el
        // siguiente ';' (lo de en medio no lo lee: ni sus llamadas ni sus variables)
        if (f.type === ";" && f.parent.type === "declaration" && sig) {
          let fin = sig;
          while (fin && fin.type !== ";") fin = siguienteHoja(raiz, fin.endIndex);
          this.saltados.push([sig.startIndex, fin ? fin.endIndex : raiz.endIndex]);
          const e = { linea: sig.startPosition.row + 1, col: sig.startPosition.column + 1, ancho: sig.text.length, nodo: f, message: "expected ',' or ';'" + delante(sig) };
          this.erroresSintaxis.push({ tipo: "esperado", nodo: f, orden: f.startIndex, linea: e.linea, col: e.col, msg: e.message, cuerpo: mensajeGcc(this.codigoOriginal, e, true) });
          continue;
        }
        const e = { linea: ant.endPosition.row + 1, col: ant.endPosition.column + 1, ancho: 1, arreglo: f.type, siguiente: sig, nodo: f,
          message: `expected '${f.type}'` + delante(sig) };
        this.erroresSintaxis.push({ tipo: "esperado", nodo: f, orden: f.startIndex, linea: e.linea, col: e.col, msg: e.message,
          cuerpo: mensajeGcc(this.codigoOriginal, e, true) });
      }
    } else if (malo) {
      const ant = malo.isMissing ? anterior(malo) : malo;
      const l = ant.endPosition.row + 1, c = ant.endPosition.column + 1;
      if (malo.isMissing) {
        const sig = siguienteHoja(raiz, malo.endIndex);
        throw new ErrorCompila(`expected '${malo.type}'` + delante(sig), l, c, { nodo: malo, ancho: 1, arreglo: malo.type, siguiente: sig });
      }
      throw new ErrorCompila("el programa no se puede leer: error de sintaxis", linea(malo), malo.startPosition.column + 1);
    }
    for (const n of raiz.namedChildren) {
      if (n.type === "function_definition") {
        const { nombre, tipo } = this.declarador(n.childForFieldName("declarator"), this.tipoBase(n.childForFieldName("type"), n));
        this.funciones.set(nombre, { nodo: n, tipo, nombre });
        if (!this.declaradas.has(nombre)) this.declaradas.set(nombre, n.startIndex);
      } else if (n.type === "declaration") {
        if (!n.childrenForFieldName("declarator").length) { this.tipoBase(n.childForFieldName("type"), n); continue; }
        for (const d of n.childrenForFieldName("declarator")) {
          const { nombre, tipo } = this.declarador(d, this.tipoBase(n.childForFieldName("type"), n));
          if (tipo.k === "fun") { if (!this.declaradas.has(nombre)) this.declaradas.set(nombre, n.startIndex); }
          else this.nuevaGlobal(n, d, null);
        }
      } else if (n.type === "comment" || n.type === "preproc_include" || n.type === "preproc_def" || n.type === "preproc_call") {
        // nada
      } else if (n.type === "struct_specifier" || n.type === "union_specifier" || n.type === "enum_specifier") {
        this.tipoBase(n);
      } else if (n.type === "type_definition") {
        this.typedef(n);
      } else if (n.type !== ";") {
        throw new NoSoportado(n.type, linea(n));
      }
    }
    // las static de dentro de las funciones: también fuera de la pila, después de las globales
    for (const f of this.funciones.values())
      for (const d of descendientes(f.nodo.childForFieldName("body"), "declaration"))
        if (esStatic(d)) for (const c of d.childrenForFieldName("declarator")) {
          const { tipo } = this.declarador(c, this.tipoBase(d.childForFieldName("type"), d));
          if (tipo.k !== "fun") this.nuevaGlobal(d, c, f.nombre);
        }
    if (!this.funciones.has("main")) throw new ErrorCompila("undefined reference to `main'", 1, 1);
    // cada función, con una dirección propia para los punteros a función; la de verdad depende del
    // código máquina que genera GCC, y el laboratorio no la sabe (la enseña como ¿?)
    [...this.funciones.values()].forEach((f, i) => { this.dirFuncion.set(f.nombre, TEXTO + 16 * i); this.funcionEn.set(TEXTO + 16 * i, f); });
    // llamadas a funciones sin declarar antes: GCC 15 da un error (y sigue leyendo: los da todos)
    const errores = [...this.erroresSintaxis], implicitas = new Set(), sugeridas = new Set();
    for (const llamada of descendientes(raiz, "call_expression")) {
      const f = llamada.childForFieldName("function");
      if (f.type !== "identifier") continue;
      if (this.saltado(llamada)) continue;
      const nombre = f.text;
      if (this.esVariableVisible(llamada, nombre) || this.globalesPorNombre.has(nombre)) continue;
      const decl = this.declaradas.get(nombre);
      if (decl !== undefined && decl < llamada.startIndex) continue;
      if (BIBLIOTECA[nombre] && this.incluidos.has(BIBLIOTECA[nombre])) continue;
      // con una cabecera que el laboratorio no conoce entera (time.h, unistd.h…), la función puede estar en ella
      if (!BIBLIOTECA[nombre] && [...this.incluidos].some(h => !CONOCIDAS.has(h)) || nombre.startsWith("__builtin_")) continue;
      if (implicitas.has(nombre)) continue;   // GCC solo lo dice la primera vez
      implicitas.add(nombre);
      const cabecera = BIBLIOTECA[nombre];
      errores.push({ tipo: "implicita", nodo: f, nombre, cabecera, primera: !!cabecera && !sugeridas.has(cabecera), orden: f.endIndex });
      if (cabecera) sugeridas.add(cabecera);
    }
    // nombres sin declarar ('x' undeclared) y un '.' con un puntero: más errores de GCC, que también los da todos
    const todoConocido = [...this.incluidos].every(h => CONOCIDAS.has(h));
    for (const fn of raiz.namedChildren.filter(n => n.type === "function_definition")) {
      const vistos = new Set();
      for (const id of descendientes(fn.childForFieldName("body"), "identifier")) {
        const p = id.parent, nombre = id.text;
        if (this.saltado(id)) continue;
        if (!todoConocido || nombre.startsWith("__") || vistos.has(nombre)) continue;
        if (p.childrenForFieldName("declarator").some(d => d.id === id.id)) continue;   // el nombre que se declara
        if (p.type === "call_expression" && p.childForFieldName("function").id === id.id) continue;   // eso es «implicit declaration»
        if (this.buscaSinEjecutar(nombre, id) || this.funciones.has(nombre) || this.declaradas.has(nombre) || this.enumeradores.has(nombre) || STD[nombre] !== undefined) continue;
        if (BIBLIOTECA[nombre] && this.incluidos.has(BIBLIOTECA[nombre])) continue;
        // lo que declara una cabecera incluida (aunque el laboratorio no lo sepa hacer), y los atributos [[…]]
        if ([...this.incluidos].some(h => (DECLARADOS[h] || []).includes(nombre) || (VARIABLES[h] || []).includes(nombre) || (OTROS[h] || []).includes(nombre))) continue;
        if (ancestros(id, fn).some(a => a.type.startsWith("attribute"))) continue;
        vistos.add(nombre);
        errores.push({ tipo: "nodeclarada", nodo: id, nombre, orden: id.endIndex });
      }
      for (const c of descendientes(fn.childForFieldName("body"), "field_expression")) {
        const o = c.childForFieldName("operator"), a = c.childForFieldName("argument");
        if (o.type !== "." || a.type !== "identifier") continue;
        const t = this.tipoSinEjecutar(a);
        if (t && sinConst(t).k === "ptr" && sinConst(sinConst(t).a).k === "struct")
          errores.push({ tipo: "puntero", nodo: o, campo: c, nombre: a.text, orden: c.endIndex });
      }
    }
    if (errores.length) throw new ErrorCompila("errores", linea(errores[0].nodo), 1, { errores });
    // un struct no se compara ni se suma: GCC da un error
    for (const b of descendientes(raiz, "binary_expression")) {
      const op = b.childForFieldName("operator");
      const ta = this.tipoEstatico(b.childForFieldName("left")), tb = this.tipoEstatico(b.childForFieldName("right"));
      if ((ta && sinConst(ta).k === "struct") || (tb && sinConst(tb).k === "struct"))
        throw new ErrorCompila(`invalid operands to binary ${op.type} (have '${(ta || T.int).nombre}' and '${(tb || T.int).nombre}')`,
          linea(op), op.startPosition.column + 1, { nodo: op, ancho: op.type.length });
    }
    for (const llamada of descendientes(raiz, "call_expression")) {
      const f = llamada.childForFieldName("function");
      if (f.type === "identifier" && !this.funciones.has(f.text) && !BIBLIOTECA[f.text] && !this.esVariableVisible(llamada, f.text) && !this.globalesPorNombre.has(f.text))
        { let g = llamada; while (g && g.type !== "function_definition") g = g.parent;
          throw new ErrorEnlace(f.text, linea(f), g ? (descendientes(g.childForFieldName("declarator"), "identifier")[0] || {}).text : "main"); }
    }
    this.colocaLiterales();
    this.colocaGlobales();
  }

  // Una variable global o static: su tipo, su valor inicial y en qué sección va
  nuevaGlobal(decl, d, funcion) {
    if (decl.children.some(c => c.type === "storage_class_specifier" && c.text === "extern")) throw new NoSoportado("variables extern", linea(decl));
    if (decl.children.some(c => c.type === "storage_class_specifier" && c.text === "_Thread_local" || c.text === "thread_local")) throw new NoSoportado("variables de cada hilo", linea(decl));
    const r = this.declarador(d, this.tipoBase(decl.childForFieldName("type"), decl));
    const valorInicial = d.type === "init_declarator" ? d.childForFieldName("value") : null;
    const tipo = arregla(r.tipo, valorInicial, this);
    if (sinConst(tipo).k === "struct" && !sinConst(tipo).completo) throw new ErrorCompila(`storage size of '${r.nombre}' isn't known`, linea(r.nodo), r.nodo.startPosition.column + 1, { nodo: r.nodo, ancho: r.nombre.length });
    // alignas(…): esa alineación, sin la que GCC añade a los arrays y structs grandes
    let alignas = null;
    for (const q of descendientes(decl, "alignas_qualifier")) {
      if (q.parent.parent.id !== decl.id && q.parent.id !== decl.id) continue;
      const arg = q.namedChildren[0];
      alignas = arg.type === "type_descriptor" ? (arg.text.trim() === "max_align_t" ? 16 : this.tipoNombre(arg).align) : Number(this.constante(arg));
    }
    // ¿lleva direcciones en el valor inicial? (otra variable, una función, un texto): va en .data.rel.local
    const conDirecciones = valorInicial && (descendientes(valorInicial, "identifier").some(i => !this.enumeradores.has(i.text)) ||
      valorInicial.type === "identifier" && !this.enumeradores.has(valorInicial.text) ||
      descendientes(valorInicial, "string_literal").length > 0 && !esCharDe1(elementoFinal(tipo)) || descendientes(valorInicial, "pointer_expression").length > 0);
    const esConst = t => t.constante || (sinConst(t).k === "arr" && esConst(sinConst(t).de));
    let seccion;
    if (esConst(tipo) && valorInicial) {
      if (conDirecciones) throw new NoSoportado("una constante global con direcciones dentro", linea(decl));
      seccion = ".rodata";
    } else if (!valorInicial) seccion = ".bss";
    else if (conDirecciones) seccion = ".data.rel.local";
    else seccion = this.todoCeros(tipo, valorInicial) ? ".bss" : ".data";
    const g = { nombre: r.nombre, tipo, linea: linea(r.nodo), decl, nodoDecl: d, valorInicial, funcion, seccion, alignas, global: true };
    this.globales = this.globales || [];
    this.globales.push(g);
    if (!funcion) {
      if (this.globalesPorNombre.has(r.nombre)) throw new NoSoportado("una global declarada dos veces", linea(decl));
      this.globalesPorNombre.set(r.nombre, g);
    }
  }

  // ¿Un valor inicial que deja todos los bytes a cero? (entonces GCC lo pone en .bss)
  todoCeros(tipo, val) {
    const r = this.mem.region(0x600000000000, tipo.tam, "prueba");
    try {
      this.inicializa(r.base, tipo, val);
      return r.b.every(x => x === 0);
    } finally { this.mem.regiones.splice(this.mem.regiones.indexOf(r), 1); }
  }

  // La alineación de una variable global o static (ix86_data_alignment de GCC, medido con GCC 15): los
  // arrays y structs de 8 bytes o más, a 8; de 16 o más, a 16; de 32 o más, a 32
  alineaGlobal(g) {
    const t = g.tipo, a = t.align;
    if (g.alignas) return Math.max(g.alignas, a);
    if (!esAgregado(t)) return a;
    return Math.max(a, t.tam >= 32 ? 32 : t.tam >= 16 ? 16 : t.tam >= 8 ? 8 : 1);
  }

  // .data y .bss: primero las globales en el orden en que se declaran, luego las static de cada función.
  // .data empieza detrás de data_start y __dso_handle (0x10 bytes); .data.rel.local (las que llevan
  // direcciones), en otro trozo detrás, alineado a lo suyo. .bss, justo al acabar .data, después del byte completed.0 de crt
  colocaGlobales() {
    if (!this.globales || !this.globales.length) return;
    this.hayGlobales = true;
    this.datos = this.mem.region(DATOS, 0x4000, ".data");
    const orden = [...this.globales.filter(g => !g.funcion), ...this.globales.filter(g => g.funcion)];
    const trozo = (lista, desde) => {
      if (!lista.length) return desde;
      let dir = Math.ceil(desde / Math.max(...lista.map(g => this.alineaGlobal(g)))) * Math.max(...lista.map(g => this.alineaGlobal(g)));
      for (const g of lista) { dir = Math.ceil(dir / this.alineaGlobal(g)) * this.alineaGlobal(g); g.dir = dir; dir += g.tipo.tam; }
      return dir;
    };
    // en programa.o, .data existe siempre antes que .data.rel.local (la crea el ensamblador al empezar)
    const subsecciones = [".data", ".data.rel.local"];
    let fin = DATOS + 0x10;
    for (const sub of subsecciones) fin = trozo(orden.filter(g => g.seccion === sub), fin);
    this.finData = fin;
    this.finBss = Math.ceil(trozo(orden.filter(g => g.seccion === ".bss"), fin + 1) / 8) * 8;
    // los valores iniciales (las constantes de .rodata ya están en su sitio)
    for (const g of orden) if (g.valorInicial && g.seccion !== ".rodata") this.inicializa(g.dir, g.tipo, g.valorInicial);
    for (const g of this.globales) g.seccionReal = g.seccion.startsWith(".data") ? ".data" : g.seccion;
    this.globalesEnOrden = [...this.globales].sort((a, b) => a.linea - b.linea);
  }

  // La sección del ejecutable a la que apunta una dirección (solo en los programas con globales)
  seccionDe(dir) {
    if (this.funcionEn.has(dir)) return ".text";
    if (dir >= RODATA && dir < RODATA + 0x1000) return ".rodata";
    if (dir >= DATOS && dir < this.finData) return ".data";
    if (dir >= this.finData && dir < this.finBss) return ".bss";
    return null;
  }

  // El tipo declarado de un nombre, sin ejecutar (para los errores de compilación). Solo nombres sueltos.
  tipoEstatico(n) {
    if (n.type === "parenthesized_expression") return this.tipoEstatico(n.namedChildren[0]);
    if (n.type !== "identifier") return null;
    let f = n;
    while (f && f.type !== "function_definition") f = f.parent;
    if (!f) return null;
    let mejor = null;
    for (const d of descendientes(f, "declaration", "parameter_declaration")) {
      if (d.startIndex > n.startIndex) continue;
      const ambito = d.type === "parameter_declaration" ? f : ambitoDe(d) || f;
      if (!dentro(n, ambito)) continue;
      for (const c of d.childrenForFieldName("declarator")) {
        let r;
        try { r = this.declarador(c, this.tipoBase(d.childForFieldName("type"), d)); } catch (e) { continue; }
        if (r.nombre === n.text && (!mejor || d.startIndex > mejor.i)) mejor = { i: d.startIndex, t: arregla(r.tipo) };
      }
    }
    return mejor && mejor.t;
  }

  esVariableVisible(nodo, nombre) {
    // ¿hay una variable o un parámetro con ese nombre en la función? (un puntero a función)
    let f = nodo;
    while (f && f.type !== "function_definition") f = f.parent;
    if (!f) return false;
    return descendientes(f, "identifier").some(i => i.text === nombre && (i.parent.type === "init_declarator" || i.parent.type.endsWith("declarator") && i.parent.type !== "function_declarator"));
  }

  // Los literales de texto, en .rodata, en el orden en que los escribe GCC: los de cada función, por orden
  colocaLiterales() {
    this.rodata = this.mem.region(RODATA, 0x1000, ".rodata", true);
    // los 4 primeros bytes son _IO_stdin_used (de crt1.o); la .rodata del programa empieza alineada a
    // lo que pida lo más exigente que lleve: un texto de 31 bytes o más (ix86_constant_alignment)
    // va alineado a 8, las constantes double, a 8 (16 las máscaras de signo), y las constantes
    // globales, a la suya. Van en el orden del archivo: las globales const donde se declaran, los
    // textos de cada función con ella; las static const de las funciones, al final
    const constantes = (this.globales || []).filter(g => g.seccion === ".rodata");
    const largos = this.literalesEnOrden().some(l => this.bytesLiteral(l).length >= 31);
    this.alineaNecesaria = this.opciones.alineaRodata || 1;
    let dir = RODATA + 4;
    const alinea = Math.max(this.alineaNecesaria, largos ? 8 : 1, ...constantes.map(g => this.alineaGlobal(g)));
    dir = Math.ceil(dir / alinea) * alinea;
    const ponConstante = g => {
      const al = this.alineaGlobal(g);
      dir = Math.ceil(dir / al) * al;
      g.dir = dir;
      this.rodata.soloLectura = false;
      try { this.inicializa(dir, g.tipo, g.valorInicial); } finally { this.rodata.soloLectura = true; }
      dir += g.tipo.tam;
    };
    const pon = bytes => {
      const k = hex(bytes);
      if (this.literales.has(k)) return;
      if (bytes.length >= 31) dir = Math.ceil(dir / 8) * 8;
      this.rodata.b.set(bytes, dir - RODATA);
      this.literales.set(k, dir);
      dir += bytes.length;
    };
    const items = [];
    for (const n of this.arbol.rootNode.namedChildren) {
      for (const lit of this.literalesEnOrden(n)) items.push(lit);
      for (const g of constantes) if (!g.funcion && g.decl.id === n.id) items.push(g);
    }
    for (const g of constantes) if (g.funcion) items.push(g);
    for (const lit of items) {
      if (lit.global) { ponConstante(lit); continue; }
      if (lit.parent.type === "init_declarator" && lit.parent.childForFieldName("declarator").type === "array_declarator") continue;
      const bytes = this.bytesLiteral(lit);
      // printf con un texto sin % y acabado en \n: GCC lo cambia por puts, sin el \n
      const arg = lit.parent;
      if (arg.type === "argument_list" && arg.parent.type === "call_expression" &&
          arg.parent.childForFieldName("function").text === "printf" && arg.namedChildren[0].id === lit.id) {
        const sinCero = bytes.slice(0, -1);
        const otros = arg.namedChildren.length - 1;
        const fmt = new TextDecoder().decode(sinCero);
        if (otros === 0 && !fmt.includes("%")) {
          if (sinCero.length === 1) continue;                         // putchar
          if (fmt.endsWith("\n")) { pon(Uint8Array.from([...sinCero.slice(0, -1), 0])); continue; }
        }
        if (otros === 1 && (fmt === "%s\n" || fmt === "%c")) continue;   // puts, putchar
      }
      pon(bytes);
    }
  }

  // Los literales de texto en el orden en que GCC los escribe en .rodata: el de la expansión del
  // código. Una llamada calcula antes las llamadas que lleva en sus argumentos (de derecha a
  // izquierda) y después pone sus propios argumentos, también de derecha a izquierda.
  literalesEnOrden(raiz = this.arbol.rootNode) {
    const out = [];
    const esLit = n => n.type === "string_literal" || n.type === "concatenated_string";
    const llamadas = n => { // las llamadas que hay dentro de n, en su orden de evaluación, sin entrar en ellas
      if (n.type === "call_expression") { visita(n); return; }
      for (const c of n.namedChildren) llamadas(c);
    };
    const directos = n => { // los literales de n que no están dentro de otra llamada
      if (esLit(n)) { out.push(n); return; }
      if (n.type === "call_expression") return;
      for (const c of n.namedChildren) directos(c);
    };
    const visita = n => {
      if (n.type === "call_expression") {
        const args = n.childForFieldName("arguments").namedChildren;
        for (let i = args.length - 1; i >= 0; i--) llamadas(args[i]);
        for (let i = args.length - 1; i >= 0; i--) directos(args[i]);
        return;
      }
      if (esLit(n)) { out.push(n); return; }
      for (const c of n.namedChildren) visita(c);
    };
    visita(raiz);
    return out;
  }

  bytesLiteral(n) {
    if (n.type === "concatenated_string") {
      const partes = n.namedChildren.filter(c => c.type === "string_literal").map(c => this.bytesLiteral(c));
      const todo = partes.flatMap(p => Array.from(p.slice(0, -1)));
      return Uint8Array.from([...todo, 0]);
    }
    const bytes = [];
    for (const c of n.namedChildren) {
      if (c.type === "string_content") bytes.push(...utf8.encode(c.text));
      else if (c.type === "escape_sequence") bytes.push(...escape(c.text));
    }
    if (n.text.startsWith("L") || n.text.startsWith("u")) throw new NoSoportado("textos anchos", linea(n));
    bytes.push(0);
    return Uint8Array.from(bytes);
  }

  // ── tipos de las declaraciones ──
  tipoBase(nodoTipo, decl) {
    if (!nodoTipo) return T.int;
    let cst = false;
    if (decl) for (const c of decl.children) if (c.type === "type_qualifier" && c.text === "const") cst = true;
    switch (nodoTipo.type) {
      case "primitive_type": {
        const t = nodoTipo.text === "bool" ? T._Bool : TYPEDEFS[nodoTipo.text] || tipoDePalabras([nodoTipo.text]);
        if (!t) throw new NoSoportado("el tipo " + nodoTipo.text, linea(nodoTipo));
        return cst ? conConst(t) : t;
      }
      case "sized_type_specifier": {
        const palabras = nodoTipo.text.split(/\s+/);
        const t = tipoDePalabras(palabras);
        if (!t) throw new NoSoportado("el tipo " + nodoTipo.text, linea(nodoTipo));
        return cst ? conConst(t) : t;
      }
      case "type_identifier": {
        const t = this.typedefs.get(nodoTipo.text) || TYPEDEFS[nodoTipo.text] || (nodoTipo.text === "FILE" && this.incluidos.has("stdio.h") ? TIPO_FILE : null);
        if (t) return cst ? conConst(t) : t;
        throw new NoSoportado("el tipo " + nodoTipo.text, linea(nodoTipo));
      }
      case "struct_specifier": case "union_specifier": {
        const t = this.tipoStruct(nodoTipo);
        return cst ? conConst(t) : t;
      }
      case "enum_specifier": {
        const t = this.tipoEnum(nodoTipo);
        return cst ? conConst(t) : t;
      }
      default:
        throw new NoSoportado("el tipo " + nodoTipo.text, linea(nodoTipo));
    }
  }

  // struct y union: los campos se colocan como en x86-64 (cada uno en un múltiplo de su alineación;
  // el tamaño, redondeado a la del más exigente). Un mismo «struct nodo» es siempre el mismo objeto.
  tipoStruct(n) {
    const union = n.type === "union_specifier";
    const nombre = n.childForFieldName("name")?.text;
    const cuerpo = n.childForFieldName("body");
    const clave = (union ? "union " : "struct ") + nombre;
    let t = nombre ? this.structs.get(clave) : null;
    if (!t) {
      t = { k: "struct", union, nombre: nombre ? clave : (union ? "union {...}" : "struct {...}"), tam: 0, align: 1, completo: false };
      if (nombre) this.structs.set(clave, t);
    }
    if (!cuerpo) return t;
    if (t.completo && t.nodoDef === n.id) return t;   // la misma definición, leída otra vez
    if (t.completo) throw new ErrorCompila(`redefinition of '${clave}'`, linea(n), n.startPosition.column + 1, { nodo: n, ancho: 6 });
    const campos = [];
    let off = 0, al = 1;
    for (const f of cuerpo.namedChildren) {
      if (f.type === "comment") continue;
      if (f.type !== "field_declaration") throw new NoSoportado("esto dentro de un struct: " + f.type, linea(f));
      if (f.children.some(c => c.type === "bitfield_clause")) throw new NoSoportado("campos de bits", linea(f));
      const base = this.tipoBase(f.childForFieldName("type"), f);
      const decls = f.childrenForFieldName("declarator");
      if (!decls.length) throw new NoSoportado("structs o unions anónimos dentro de otro", linea(f));
      for (const d of decls) {
        const r = this.declarador(d, base);
        const ft = arregla(r.tipo);
        if (ft.k === "arr" && ft.n === 0) throw new NoSoportado("arrays sin tamaño al final de un struct", linea(f));
        if (ft.k === "struct" && !ft.completo) throw new ErrorCompila(`field '${r.nombre}' has incomplete type`, linea(d), d.startPosition.column + 1, { nodo: d, ancho: r.nombre.length });
        const a = ft.align;
        al = Math.max(al, a);
        const desp = union ? 0 : Math.ceil(off / a) * a;
        campos.push({ nombre: r.nombre, tipo: ft, desp, nodo: r.nodo });
        off = union ? Math.max(off, ft.tam) : desp + ft.tam;
      }
    }
    if (!campos.length) throw new NoSoportado("un struct vacío", linea(n));
    Object.assign(t, { campos, align: al, tam: Math.ceil(off / al) * al, completo: true, nodoDef: n.id });
    return t;
  }

  // enum: un entero (unsigned int si ningún valor es negativo, como GCC), con sus constantes
  tipoEnum(n) {
    const nombre = n.childForFieldName("name")?.text;
    const clave = "enum " + nombre;
    let t = nombre ? this.structs.get(clave) : null;
    const cuerpo = n.childForFieldName("body");
    if (!t) {
      t = { k: "ent", nombre: nombre ? clave : "enum {...}", tam: 4, align: 4, sig: false, enum: true, valoresEnum: new Map() };
      if (nombre) this.structs.set(clave, t);
    }
    if (cuerpo) {
      let v = 0n;
      for (const e of cuerpo.namedChildren.filter(c => c.type === "enumerator")) {
        const val = e.childForFieldName("value");
        if (val) v = this.evalua(val).v;
        this.enumeradores.set(e.childForFieldName("name").text, v);
        t.valoresEnum?.set(e.childForFieldName("name").text, v);
        if (v < 0n) t.sig = true;
        v += 1n;
      }
    }
    return t;
  }

  typedef(n) {
    const base = this.tipoBase(n.childForFieldName("type"), n);
    for (const d of n.childrenForFieldName("declarator")) {
      const r = this.declarador(d, base);
      this.typedefs.set(r.nombre, conNombre(arregla(r.tipo), r.nombre));
    }
  }

  declarador(d, base) {
    switch (d.type) {
      case "identifier": case "field_identifier": case "type_identifier": return { nombre: d.text, tipo: base, nodo: d };
      case "init_declarator": return this.declarador(d.childForFieldName("declarator"), base);
      case "pointer_declarator": {
        let p = puntero(base);
        if (d.children.some(c => c.type === "type_qualifier" && c.text === "const")) p = conConst(p);
        return this.declarador(d.childForFieldName("declarator"), p);
      }
      case "array_declarator": case "abstract_array_declarator": {
        const tam = d.childForFieldName("size");
        let n = null;
        if (tam) n = Number(this.constante(tam));
        const pend = { pendienteArray: true, de: base, n, nodo: d };
        return d.childForFieldName("declarator") ? this.declarador(d.childForFieldName("declarator"), pend) : { nombre: null, tipo: pend, nodo: d };
      }
      case "function_declarator": case "abstract_function_declarator": {
        // una función que devuelve base; lo de dentro dice qué es el nombre: la función misma, o un
        // puntero a ella (int (*f)(int))
        const params = [];
        let variadica = false;
        const lista = d.childForFieldName("parameters");
        for (const p of lista.namedChildren) {
          if (p.type === "variadic_parameter") { variadica = true; continue; }
          if (p.type !== "parameter_declaration") continue;
          const bt = this.tipoBase(p.childForFieldName("type"), p);
          const dd = p.childForFieldName("declarator");
          if (!dd) { if (bt.k !== "void") params.push({ nombre: null, tipo: bt }); continue; }
          const r = this.declarador(dd, bt);
          let t = arregla(r.tipo);
          if (t.k === "arr") t = puntero(t.de);          // un parámetro array es un puntero
          if (t.k === "fun") t = puntero(t);             // y uno función, un puntero a función
          params.push({ nombre: r.nombre, tipo: t, nodo: r.nodo });
        }
        const f = funcion(base, params.map(p => p.tipo), variadica);
        f.params = params.map(p => p.tipo);
        const ft = { ...f, parametros: params };
        const dentroDe = d.childForFieldName("declarator");
        if (!dentroDe) return { nombre: null, tipo: ft, nodo: d };
        return this.declarador(dentroDe, ft);
      }
      case "abstract_pointer_declarator": {
        let p = puntero(base);
        if (d.children.some(c => c.type === "type_qualifier" && c.text === "const")) p = conConst(p);
        const dentroDe = d.childForFieldName("declarator");
        return dentroDe ? this.declarador(dentroDe, p) : { nombre: null, tipo: p, nodo: d };
      }
      case "parenthesized_declarator": case "abstract_parenthesized_declarator": return this.declarador(d.namedChildren[0], base);
      default: throw new NoSoportado("la declaración " + d.type, linea(d));
    }
  }

  constante(n) {
    const v = this.evalua(n);
    return v.v;
  }

  // ── la colocación de las variables en el marco, como GCC -O0 ──
  colocacion(f) {
    if (f.colocacion) return f.colocacion;
    const def = f.nodo;
    const params = f.tipo.parametros.filter(p => p.nombre);
    const locales = [];
    const cuerpo = def.childForFieldName("body");
    for (const d of descendientes(cuerpo, "declaration")) {
      const bt = this.tipoBase(d.childForFieldName("type"), d);
      if (!d.childrenForFieldName("declarator").length) continue;
      for (const c of d.childrenForFieldName("declarator")) {
        const r = this.declarador(c, bt);
        let t = arregla(r.tipo, c.type === "init_declarator" ? c.childForFieldName("value") : null, this);
        if (t.k === "fun") continue;
        if (esStatic(d)) continue;   // una static: fuera de la pila (colocaGlobales)
        const ambito = ambitoDe(d);
        locales.push({ nombre: r.nombre, tipo: t, linea: linea(r.nodo), decl: c, nodoNombre: r.nodo, ambito, indice: c.startIndex });
      }
    }
    // ¿lleva canario? (-fstack-protector-strong: arrays o variables cuya dirección se toma)
    const direcciones = new Set(descendientes(cuerpo, "pointer_expression").filter(p => p.child(0).type === "&" && p.childForFieldName("argument").type === "identifier").map(p => p.childForFieldName("argument").text));
    const fase = v => faseProtector(v.tipo);
    const protegida = locales.some(v => fase(v) > 0 || direcciones.has(v.nombre)) || params.some(p => direcciones.has(p.nombre));
    // Cómo coloca GCC 15 -O0 las variables (cfgexpand.cc, stack_var_cmp): de arriba abajo, por tamaño
    // de mayor a menor; a igual tamaño, primero las que viven en SSA (las que no son arrays ni tienen
    // su dirección tomada) y luego las demás. Entre las SSA manda el número de versión: primero las que
    // tienen una sola definición en línea recta, por el orden de esa definición (la última, arriba), y
    // después las que se redefinen (en un bucle, en una rama), por orden de declaración. Entre las demás,
    // la declarada después va arriba. Con canario (rbp-8, o rbp-24 si la función guarda rbx), primero
    // van los arrays de char, luego los demás arrays y por último el resto.
    for (const v of locales) {
      v.ssa = !esAgregado(v.tipo) && !direcciones.has(v.nombre);
      const defs = this.definiciones(cuerpo, v, locales);
      v.primeraDef = defs.length ? defs[0].startIndex : v.indice;
      const bloque = v.ambito || cuerpo;
      // una redefinición en un bucle o en una rama necesita un PHI; en línea recta, no. La parte de
      // actualizar de un for (p = p->sig) es un bucle aunque la variable se declare en el mismo for
      // GCC construye el SSA «podado»: solo hay PHI donde el valor de antes sigue vivo. En un bucle, si
      // se usa en el bucle antes de redefinirse (o después del bucle); en una rama, si se usa después
      const usos = this.usos(cuerpo, v, locales);
      const rangoEn = (x, L) => {   // el orden en que se ejecuta dentro de una vuelta del bucle
        if (L.type !== "for_statement") return [0, x.startIndex];
        const parte = ["condition", "body", "update"].findIndex(c => L.childForFieldName(c) && dentro(x, L.childForFieldName(c)));
        return [parte, x.startIndex];
      };
      const antesQue = (a, b, L) => { const [p, i] = rangoEn(a, L), [q, j] = rangoEn(b, L); return p < q || (p === q && i < j); };
      const usaAntes = d => d.type === "update_expression" || (d.type === "assignment_expression" && d.childForFieldName("operator").type !== "=");
      const conPhi = d => {
        for (const L of ancestros(d, bloque)) {
          if (["for_statement", "while_statement", "do_statement"].includes(L.type)) {
            if (usos.some(u => u.startIndex >= L.endIndex)) return true;
            const dentroDeL = defs.filter(x => dentro(x, L) && !(L.type === "for_statement" && L.childForFieldName("initializer") && dentro(x, L.childForFieldName("initializer"))));
            const primera = dentroDeL.reduce((m, x) => (!m || antesQue(x, m, L) ? x : m), null);
            if (usaAntes(primera) || usos.some(u => dentro(u, L) && antesQue(u, primera, L))) return true;
          } else if (["if_statement", "switch_statement", "conditional_expression"].includes(L.type)) {
            if (usos.some(u => u.startIndex >= L.endIndex)) return true;
          }
        }
        // la parte de actualizar de un for (p = p->sig), con la variable declarada en el mismo for
        return bloque.type === "for_statement" && !!bloque.childForFieldName("update") && dentro(d, bloque.childForFieldName("update"));
      };
      v.redefinida = defs.some(conPhi);
    }
    const rango = v => (!v.ssa ? 0 : v.redefinida ? 1 : 2);
    const orden = lista => [...lista].sort((a, b) => b.tipo.tam - a.tipo.tam || rango(b) - rango(a) ||
      (rango(a) === 2 ? b.primeraDef - a.primeraDef : b.indice - a.indice));
    // los registros que GCC guarda (push rbx, r12…): 8 bytes cada uno, en un hueco redondeado a 16
    const guardados = Math.ceil(this.registrosGuardados(f) * 8 / 16) * 16;
    let off = guardados + (protegida ? 8 : 0);
    const sube = (tam, al) => { off = Math.ceil((off + tam) / al) * al; return -off; };
    const fases = protegida
      ? [locales.filter(v => fase(v) === 1), locales.filter(v => fase(v) === 2), locales.filter(v => fase(v) === 0)]
      : [locales];
    // un array, struct o union de 16 bytes o más, alineado a 16 (ix86_local_alignment)
    for (const fs of fases) for (const v of orden(fs)) v.desp = sube(v.tipo.tam, esAgregado(v.tipo) && v.tipo.tam >= 16 ? 16 : v.tipo.align);
    // los huecos para reales que sobreviven a una llamada: debajo de las variables, a 16 más 8
    if (f.huecosReales) off = Math.ceil(off / 16) * 16 + 8 * f.huecosReales;
    if (off > 0) off = Math.ceil(off / 16) * 16;
    // los parámetros pequeños (char, short, bool) ocupan un hueco de 4 bytes; el valor, en su primer byte.
    // Un struct de más de 16 bytes no llega en registros (clase MEMORY del ABI): quien llama lo copia
    // en su pila, justo encima de la dirección de vuelta, en rbp+16 de la función llamada
    let enPila = 0;
    for (const p of params) {
      if (sinConst(p.tipo).k === "struct" && p.tipo.tam > 16) { p.desp = 16 + enPila; enPila += Math.ceil(p.tipo.tam / 8) * 8; continue; }
      p.desp = sube(Math.max(p.tipo.tam, 4), Math.max(p.tipo.align, 4));
    }
    const total = Math.ceil(off / 16) * 16;
    const llama = descendientes(cuerpo, "call_expression").length > 0;
    f.colocacion = { params, locales, tamMarco: total, canario: protegida ? guardados + 8 : 0, enPila };
    return f.colocacion;
  }

  // Lo que el laboratorio hace distinto de gdb, aunque el programa salga igual
  avisosLab() {
    const out = [];
    for (const n of descendientes(this.arbol.rootNode, "if_statement", "while_statement", "do_statement", "for_statement")) {
      const c = n.type === "for_statement" ? n.childForFieldName("condition") : n.childForFieldName("condition");
      if (c && c.startPosition.row !== c.endPosition.row && descendientes(c, "call_expression").length)
        out.push(`La condición de la línea ${linea(c)} ocupa varias líneas. gdb se para en ellas, una tras otra, mientras la comprueba; el laboratorio la comprueba de una vez.`);
    }
    return out;
  }

  // Los sitios donde se lee una variable local (no los que solo le dan valor con =)
  usos(cuerpo, v, locales) {
    const resuelve = (nodo) => {
      let mejor = null;
      for (const w of locales) if (w.nombre === v.nombre && (!w.ambito || dentro(nodo, w.ambito)) && w.indice < nodo.startIndex && (!mejor || w.indice > mejor.indice)) mejor = w;
      return mejor;
    };
    return descendientes(cuerpo, "identifier").filter(n => {
      if (n.text !== v.nombre || resuelve(n) !== v) return false;
      const p = n.parent;
      if (p.type === "init_declarator" && p.childForFieldName("declarator").id === n.id) return false;
      if (p.type.endsWith("declarator")) return false;
      if (p.type === "assignment_expression" && p.childForFieldName("left").id === n.id && p.childForFieldName("operator").type === "=") return false;
      return true;
    });
  }

  // Los sitios donde se da valor a una variable local (su declaración con valor, asignaciones, ++ y --)
  definiciones(cuerpo, v, locales) {
    const out = [];
    if (v.decl.type === "init_declarator") out.push(v.decl);
    const resuelve = (nodo) => {
      let mejor = null;
      for (const w of locales) if (w.nombre === v.nombre && (!w.ambito || dentro(nodo, w.ambito)) && w.indice < nodo.startIndex && (!mejor || w.indice > mejor.indice)) mejor = w;
      return mejor;
    };
    for (const n of descendientes(cuerpo, "assignment_expression", "update_expression")) {
      const iz = n.type === "assignment_expression" ? n.childForFieldName("left") : n.childForFieldName("argument");
      if (iz.type === "identifier" && iz.text === v.nombre && resuelve(n) === v) out.push(n);
    }
    return out.sort((a, b) => a.startIndex - b.startIndex);
  }

  // GCC -O0 guarda registros (push rbx, r12, r13…) cuando valores ya calculados tienen que sobrevivir a
  // una llamada: uno por valor. Los argumentos se calculan de derecha a izquierda, y en GIMPLE un
  // argumento que no es una constante ni una variable local sencilla se calcula antes, en un temporal:
  // si a su izquierda queda una llamada, ese temporal vive en un registro guardado. Igual a la izquierda
  // de un operador con una llamada a la derecha. Cuenta los que hacen falta a la vez, en lo peor
  registrosGuardados(f) {
    const cuerpo = f.nodo.childForFieldName("body");
    const conLlamada = n => n.type === "call_expression" || descendientes(n, "call_expression").length > 0;
    // ¿es una variable local o un parámetro de esta función? su tipo; si no, null
    const local = n => this.tipoEstatico(n);
    const promociona = t => t && (["bool"].includes(sinConst(t).k) || (sinConst(t).k === "ent" && t.tam < 4) || (sinConst(t).k === "real" && t.tam === 4));
    // lo que no necesita un temporal: una constante entera, una variable local, sizeof, &x, un texto, una
    // función, una global array o const entera (son constantes), o eso mismo con un cast o paréntesis
    const trivial = (n, comoArgumento = false) => {
      switch (n.type) {
        case "number_literal": return numero(n.text, linea(n)).t.k !== "real";
        case "char_literal": case "string_literal": case "concatenated_string": case "true": case "false": case "null": case "sizeof_expression": return true;
        case "parenthesized_expression": return trivial(n.namedChildren[0], comoArgumento);
        case "cast_expression": return trivial(n.childForFieldName("value"));
        case "pointer_expression": return n.child(0).type === "&" && n.childForFieldName("argument").type === "identifier";
        case "identifier": {
          const t = local(n);
          if (t) return !(comoArgumento && promociona(t));
          if (this.enumeradores.has(n.text) || this.funciones.has(n.text)) return true;
          const g = this.globalesPorNombre.get(n.text);
          if (!g) return true;
          if (sinConst(g.tipo).k === "arr") return true;
          return g.seccion === ".rodata" && sinConst(g.tipo).k === "ent";
        }
        default: return false;
      }
    };
    // un valor real calculado (no una constante) que vive a través de una llamada no va en un registro
    // guardado (no los hay para reales): va en un hueco de la pila, debajo de las variables
    const real = n => {
      switch (n.type) {
        case "parenthesized_expression": return real(n.namedChildren[0]);
        case "call_expression": {
          const fn = n.childForFieldName("function");
          const t = fn.type === "identifier" ? (this.funciones.get(fn.text)?.tipo.ret || TIPO_DEVUELTO[fn.text]) : null;
          return !!t && t.k === "real";
        }
        case "binary_expression": return !["==", "!=", "<", ">", "<=", ">=", "&&", "||"].includes(n.childForFieldName("operator").type) &&
          (real(n.childForFieldName("left")) || real(n.childForFieldName("right")));
        case "identifier": { const t = local(n) || this.globalesPorNombre.get(n.text)?.tipo; return !!t && sinConst(t).k === "real"; }
        case "cast_expression": { try { return this.tipoNombre(n.childForFieldName("type")).k === "real"; } catch { return false; } }
        default: return false;
      }
    };
    const calculado = n => !["number_literal", "identifier", "parenthesized_expression"].includes(n.type) || (n.type === "parenthesized_expression" && calculado(n.namedChildren[0]));
    let huecos = 0;
    const necesita = n => {
      if (n.type === "call_expression") {
        const args = n.childForFieldName("arguments").namedChildren.filter(a => a.type !== "comment");
        let vivos = 0, peor = 0;
        for (let i = args.length - 1; i >= 0; i--) {
          if (conLlamada(args[i])) peor = Math.max(peor, vivos + necesita(args[i]));
          if (!trivial(args[i], true)) vivos++;
        }
        return Math.max(peor, necesita(n.childForFieldName("function")));
      }
      if (n.type === "binary_expression") {
        const op = n.childForFieldName("operator").type;
        const iz = n.childForFieldName("left"), de = n.childForFieldName("right");
        if (op === "&&" || op === "||") return Math.max(necesita(iz), necesita(de));
        // en una operación conmutativa, GCC pone una variable a la derecha (tree_swap_operands_p): g + f()
        // se calcula como f() + g, y g se lee después de la llamada
        if (["+", "*", "&", "|", "^", "==", "!="].includes(op) && iz.type === "identifier" && !conLlamada(iz)) return necesita(de);
        if (conLlamada(de) && !trivial(iz) && real(iz) && calculado(iz)) { huecos = Math.max(huecos, 1); return Math.max(necesita(iz), necesita(de)); }
        return Math.max(necesita(iz), conLlamada(de) ? (trivial(iz) ? 0 : 1) + necesita(de) : 0);
      }
      let peor = 0;
      for (const c of n.namedChildren) peor = Math.max(peor, necesita(c));
      return peor;
    };
    const n = necesita(cuerpo);
    f.huecosReales = huecos;
    return n;
  }

  // ── la ejecución ──
  corre() {
    this.pila = this.mem.region(PILA_BASE, PILA_FIN - PILA_BASE, "pila");
    // la pila de antes de main tiene lo que dejó el arranque del programa: no se sabe
    this.pila.def.fill(0);
    this.bajo = PILA_FIN;             // lo más bajo de la pila que han escrito las funciones del programa
    const main = this.funciones.get("main");
    let codigo = 0;
    let senal = null, noSoportado = null, hondo = 0;
    try {
      const r = this.llama(main, [], null);
      codigo = Number(BigInt.asIntN(8, r ? r.v : 0n) & 0xffn);
      this.archivos.alSalir();
    } catch (e) {
      if (e instanceof Salida) { codigo = e.codigo & 0xff; this.archivos.alSalir(); }
      else if (e instanceof Senal) senal = e;
      else if (e instanceof Cortado) { /* el programa sigue: se para la traza */ }
      else if (e instanceof NoSoportado) { noSoportado = { que: e.message, linea: e.linea ?? null }; }
      // una recursión muy honda llena la pila del propio navegador («Maximum call stack…», «too much recursion»)
      else if (/call stack|recursion/i.test(e.message)) hondo = this.marcos.length;
      else throw e;
    }
    this.flush();
    const salida = this.decoder.decode(Uint8Array.from(this.salida));
    const out = { ejecucion: { salida, codigo_salida: codigo }, pasos: this.pasos, cortado: this.pasos.length >= MAX_PASOS || hondo > 0 };
    if (hondo) out.hondo = hondo;
    if (this.archivos.disco.size) out.archivos_al_final = this.archivos.carpeta();
    if (noSoportado) { out.noSoportado = noSoportado; out.ejecucion.codigo_salida = null; }
    if (senal) {
      out.ejecucion.codigo_salida = null;
      out.ejecucion.senal = senal.senal;
      out.senal = { senal: senal.senal, linea: senal.extra?.sinLinea || !this.ultimaParada ? null : this.ultimaParada.linea };
    }
    return out;
  }

  flush() {}

  // Una llamada: un marco nuevo debajo del de quien llama. Si la hace la biblioteca (el comparador de
  // qsort), opciones.marco dice dónde queda (debajo de los marcos de la biblioteca, que no se ven) y
  // opciones.libc, quién llama
  llama(f, args, desde, opciones = {}) {
    const col = this.colocacion(f);
    const llamante = this.marcos[this.marcos.length - 1];
    const marco = opciones.marco ?? (llamante ? llamante.marco - llamante.f.colocacion.tamMarco - col.enPila - 16 : MARCO_MAIN);
    const m = { f, marco, ambitos: [new Map()], vars: [], linea: linea(f.nodo), nodo: null, desde: opciones.libc };
    if (opciones.libc) this.mem.olvida(marco, 16);              // el rbp de la biblioteca y la vuelta: no se saben
    else if (llamante) {
      this.palabraPila(marco, BigInt(llamante.marco));          // el rbp guardado de quien llama
      this.mem.olvida(marco + 8, 8);                             // la dirección de vuelta: en .text, no se sabe
    }
    this.bajo = Math.min(this.bajo, marco - col.tamMarco);
    // los parámetros, en sus sitios
    col.params.forEach((p, i) => {
      const v = { nombre: p.nombre, tipo: p.tipo, dir: marco + p.desp, linea: linea(p.nodo), argumento: true, ambito: null };
      this.guarda(v.dir, p.tipo, args[i]);
      m.vars.push(v);
      m.ambitos[0].set(p.nombre, v);
    });
    for (const l of col.locales) {
      const v = { nombre: l.nombre, tipo: l.tipo, dir: marco + l.desp, linea: l.linea, argumento: false, ambito: l.ambito, decl: l.decl };
      m.vars.push(v);
      l.var = v;
      m.porDecl = m.porDecl || new Map();
      m.porDecl.set(l.decl.id, v);
    }
    if (this.marcos.length > 2000) throw new Senal("SIGSEGV");
    if (col.canario) { this.mem.escribe(marco - col.canario, CANARIO); this.mem.olvida(marco - col.canario + 1, 7); }   // el canario: un 0 y 7 bytes al azar
    this.marcos.push(m);
    let ret = null;
    try {
      this.bloque(f.nodo.childForFieldName("body"), true);
    } catch (e) {
      if (e instanceof Salto && e.tipo === "return") ret = e.valor;
      else throw e;
    }
    // la llave que cierra la función
    const cuerpo = f.nodo.childForFieldName("body");
    this.parada(cuerpo.lastChild, { forzar: true });
    if (col.canario && hex(this.mem.lee(marco - col.canario, 8)) !== hex(CANARIO)) {
      // __stack_chk_fail: glibc escribe el aviso por la salida de error y aborta
      this.escribe(utf8.encode("*** stack smashing detected ***: terminated\n"));
      throw new Senal("SIGABRT", { sinLinea: true });
    }
    this.marcos.pop();
    if (this.marcos.length) this.marco().volvio = true;
    const tret = f.tipo.ret;
    if (tret.k === "void") this.vuelve = { funcion: f.nombre, tipo: "void" };
    else {
      const v = ret ? convierte(ret.v, ret.t, tret) : 0n;   // sin return: lo que hubiera en rax
      ret = valor(tret, v);
      // el valor que devuelve, como lo dice finish: con el tipo de verdad, sin el nombre del typedef (size_t → unsigned long)
      const real = tret.base && typeof tret.base === "string" ? Object.assign(Object.create(tret), { nombre: tret.base }) : tret;
      this.vuelve = { funcion: f.nombre, tipo: tret.nombre, valor: this.describeValor(real, v) };
    }
    return ret;
  }

  describeValor(t, v) {
    const d = { tipo: t.nombre, tam: t.tam, dir: null, clase: clase(t) };
    if (t.k === "real") d.valor = gdbReal(v, t.tam);
    else if (t.k === "bool") d.valor = v ? "true" : "false";
    else if (t.k === "ptr") Object.assign(d, this.describePuntero(t, v));
    else d.valor = Number(v);
    return d;
  }

  // Una parada: aquí gdb se detendría con `step`. Se guarda el estado entero.
  parada(nodo, { forzar = false } = {}) {
    const m = this.marcos[this.marcos.length - 1];
    const l = linea(nodo);
    // gdb no se para en la línea donde se declara la función (la de su nombre): en una función de una
    // sola línea, no se para nunca
    if (l === linea(m.f.nodo.childForFieldName("declarator"))) return;
    if (!forzar && this.ultimaParada && this.ultimaParada.marco === m && this.ultimaParada.linea === l && !this.vuelve) return;
    m.linea = l;
    m.nodo = nodo;
    m.volvio = false;
    if (this.pasos.length >= MAX_PASOS) throw new Cortado();
    const paso = { linea: l, pila: [], monton: [], escribe: "", eventos: [] };
    for (let i = this.marcos.length - 1; i >= 0; i--) paso.pila.push(this.fotoMarco(this.marcos[i]));
    const glob = this.hayGlobales ? this.globalesEnOrden.map(g => this.fotoGlobal(g)) : null;
    paso.monton = this.fotoMonton(paso.pila, glob || []);
    if (glob) paso.globales = glob;
    if (this.archivos.disco.size) paso.archivos = this.archivos.carpeta();
    paso.eventos = this.eventosMonton.splice(0);
    paso.escribe = this.decoder.decode(Uint8Array.from(this.salida.slice(this.escrito)), { stream: true });
    this.escrito = this.salida.length;
    if (this.vuelve) { paso.vuelve = this.vuelve; this.vuelve = null; }
    this.pasos.push(paso);
    this.ultimaParada = { marco: m, linea: l };
  }

  fotoMarco(m) {
    let visibles = m.vars.filter(v => !v.ambito || (m.nodo && dentro(m.nodo, v.ambito)));
    // si dos tienen el mismo nombre, gdb enseña la del bloque más de dentro
    const tapa = (a, b) => a !== b && a.nombre === b.nombre && b.ambito && (!a.ambito || (dentro(b.ambito, a.ambito) && b.ambito.id !== a.ambito.id));
    visibles = visibles.filter(a => !visibles.some(b => tapa(a, b)));
    const ordenadas = [...visibles.filter(v => v.argumento), ...visibles.filter(v => !v.argumento).sort((a, b) => a.decl.startIndex - b.decl.startIndex)];
    const foto = { funcion: m.f.nombre, linea: m.linea, variables: ordenadas.map(v => this.fotoVariable(v)), marco: m.marco };
    if (m.desde) foto.desde = m.desde;
    return foto;
  }

  fotoGlobal(g) {
    const d = this.describe(g.dir, g.tipo);
    d.nombre = g.nombre; d.linea = g.linea;
    if (g.funcion) d.funcion = g.funcion;
    d.seccion = g.seccionReal;
    return d;
  }

  fotoVariable(v) {
    const d = this.describe(v.dir, v.tipo);
    d.nombre = v.nombre; d.linea = v.linea; d.argumento = v.argumento;
    return d;
  }

  // Lo que hay en una dirección, visto con un tipo: como hace rastro_gdb.valor
  describe(dir, t) {
    const bytes = this.mem.lee(dir, t.tam);
    const d = { tipo: t.nombre, tam: t.tam, dir, bytes: hex(bytes), clase: clase(t) };
    const tb = sinConst(t);
    const def = this.mem.leeDef(dir, t.tam);
    if (def.some(x => x !== 1)) {
      // restos (def 0): en el programa de verdad, lo que hubiera antes en esa memoria. No se inventa: «??».
      // Una dirección de función (def 2): el programa la ha escrito, pero el laboratorio no la sabe
      d.sinValor = true;
      d.bytes = Array.from(bytes, (b, i) => def[i] === 1 ? b.toString(16).padStart(2, "0") : "??").join("");
      if (tb.k === "ptr" && def.every(x => x === 2)) {
        const f = this.funcionEn.get(Number(this.mem.leeValor(dir, tb)));
        Object.assign(d, { apunta_a: tb.a.nombre, tam_destino: 0, funcion: f.nombre, zona: "solo lectura", sinDireccion: true });
        if (this.hayGlobales) d.seccion = ".text";
        return d;
      }
      if (tb.k !== "arr" && tb.k !== "struct") return d;
    }
    if (tb.k === "arr") {
      d.elementos = [];
      for (let i = 0; i < Math.min(tb.n, 64); i++) d.elementos.push(this.describe(dir + i * tb.de.tam, tb.de));
      if (esCharDe1(sinConst(tb.de)) && !d.sinValor) {
        const z = bytes.indexOf(0);
        d.texto = new TextDecoder("utf-8").decode(z < 0 ? bytes : bytes.slice(0, z));
      }
    } else if (tb.k === "real") {
      const x = this.mem.leeValor(dir, tb);
      d.valor = tb.tam === 4 ? N.reprFloat(x) : N.reprPython(x);
      if (Number.isFinite(x)) d.exacto = N.exacto(x);
    } else if (tb.k === "bool") d.valor = this.mem.leeValor(dir, tb) ? "true" : "false";
    else if (tb.k === "ent") d.valor = Number(this.mem.leeValor(dir, tb));
    else if (tb.k === "ptr") {
      Object.assign(d, this.describePuntero(tb, this.mem.leeValor(dir, tb)));
      Object.defineProperty(d, "tipoDestino", { value: tb.a, enumerable: false });   // para dar tipo a los bloques; no sale en la traza
    }
    else if (tb.k === "struct") {
      d.clase = tb.union ? "union" : "struct";
      d.campos = tb.campos.map(c => Object.assign(this.describe(dir + c.desp, c.tipo), { nombre: c.nombre, desplazamiento: c.desp }));
    }
    else throw new NoSoportado("enseñar una variable de tipo " + t.nombre);
    return d;
  }

  describePuntero(t, v) {
    const d = { valor: Number(v), apunta_a: t.a.nombre, tam_destino: sinConst(t.a).k === "void" ? 0 : t.a.tam };
    if (v && esCharDe1(sinConst(t.a))) {
      try {
        const crudo = this.mem.lee(Number(v), 64);
        const z = crudo.indexOf(0);
        d.cadena = new TextDecoder("utf-8").decode(z < 0 ? crudo : crudo.slice(0, z));
      } catch (e) { if (!(e instanceof Senal)) throw e; }
    }
    if (v && sinConst(t.a) === TIPO_FILE) { const a = this.archivos.estado(Number(v)); if (a) d.archivo = a; }
    if (v) {
      const r = this.mem.regiones.find(r => Number(v) >= r.base && Number(v) < r.base + r.tam);
      if (r && r.soloLectura) d.zona = "solo lectura";
      // en los programas con globales, también la sección del ejecutable a la que apunta
      if (this.hayGlobales) { const sec = this.seccionDe(Number(v)); if (sec) d.seccion = sec; }
    }
    return d;
  }

  marco() { return this.marcos[this.marcos.length - 1]; }

  // ── las sentencias ──
  bloque(n, esCuerpo = false) {
    const m = this.marco();
    if (!esCuerpo) m.ambitos.push(new Map());
    try {
      for (const s of n.namedChildren) this.sentencia(s);
    } finally {
      if (!esCuerpo) m.ambitos.pop();
    }
  }

  sentencia(s) {
    switch (s.type) {
      case "comment": return;
      case "compound_statement": return this.bloque(s);
      case "declaration": return this.declaracion(s);
      case "expression_statement": {
        if (!s.namedChildren.length) return;
        // (void) x; no genera código: gdb no se para ahí
        const e = s.namedChildren[0];
        if (e.type === "cast_expression" && e.childForFieldName("type").text === "void" && e.childForFieldName("value").type === "identifier") return;
        this.parada(s);
        this.evalua(s.namedChildren[0]);
        return;
      }
      case "return_statement": {
        this.parada(s);
        const e = s.namedChildren[0];
        throw new Salto("return", e ? this.evalua(e) : null);
      }
      case "if_statement": {
        this.parada(s);
        const c = this.evalua(s.childForFieldName("condition"));
        if (verdad(c)) this.sentencia(s.childForFieldName("consequence"));
        else {
          const alt = s.childForFieldName("alternative");
          if (alt) this.sentencia(alt.type === "else_clause" ? alt.namedChildren[0] : alt);
        }
        return;
      }
      case "else_clause": return this.sentencia(s.namedChildren[0]);
      case "while_statement": {
        for (;;) {
          this.parada(s, { forzar: true });
          if (!verdad(this.evalua(s.childForFieldName("condition")))) break;
          try { this.sentencia(s.childForFieldName("body")); }
          catch (e) { if (e instanceof Salto && e.tipo === "break") break; if (!(e instanceof Salto && e.tipo === "continue")) throw e; }
        }
        return;
      }
      case "do_statement": {
        const cond = s.childForFieldName("condition");
        for (;;) {
          try { this.sentencia(s.childForFieldName("body")); }
          catch (e) { if (e instanceof Salto && e.tipo === "break") break; if (!(e instanceof Salto && e.tipo === "continue")) throw e; }
          this.parada(cond, { forzar: true });
          if (!verdad(this.evalua(cond))) break;
        }
        return;
      }
      case "for_statement": {
        const m = this.marco();
        m.ambitos.push(new Map());
        try {
          this.parada(s, { forzar: true });
          const ini = s.childForFieldName("initializer");
          if (ini) { if (ini.type === "declaration") this.declaracion(ini, false); else this.evalua(ini); }
          const cond = s.childForFieldName("condition"), act = s.childForFieldName("update");
          for (;;) {
            if (cond && !verdad(this.evalua(cond))) break;
            try { this.sentencia(s.childForFieldName("body")); }
            catch (e) { if (e instanceof Salto && e.tipo === "break") break; if (!(e instanceof Salto && e.tipo === "continue")) throw e; }
            this.parada(s, { forzar: true });
            if (act) this.evalua(act);
          }
        } finally { m.ambitos.pop(); }
        return;
      }
      case "switch_statement": {
        this.parada(s);
        const v = this.evalua(s.childForFieldName("condition"));
        const casos = s.childForFieldName("body").namedChildren.filter(c => c.type === "case_statement");
        let i = casos.findIndex(c => c.childForFieldName("value") && this.evalua(c.childForFieldName("value")).v === convierte(v.v, v.t, promueve(v.t)));
        if (i < 0) i = casos.findIndex(c => !c.childForFieldName("value"));
        if (i < 0) return;
        try {
          for (; i < casos.length; i++)
            for (const st of casos[i].namedChildren) if (st.id !== (casos[i].childForFieldName("value") || {}).id) this.sentencia(st);
        } catch (e) { if (!(e instanceof Salto && e.tipo === "break")) throw e; }
        return;
      }
      case "break_statement": this.parada(s); throw new Salto("break");
      case "continue_statement": this.parada(s); throw new Salto("continue");
      case "labeled_statement": return this.sentencia(s.namedChildren[s.namedChildren.length - 1]);
      case ";": return;
      default: throw new NoSoportado("la sentencia " + s.type, linea(s));
    }
  }

  declaracion(d, conParada = true) {
    const m = this.marco();
    const ambito = m.ambitos[m.ambitos.length - 1];
    const decls = d.childrenForFieldName("declarator");
    if (esStatic(d)) {
      // una static: ya tiene su valor desde que arrancó el programa; aquí solo empieza a verse su nombre
      for (const c of decls) { const g = (this.globales || []).find(x => x.nodoDecl.id === c.id); if (g) ambito.set(g.nombre, g); }
      return;
    }
    const conValor = decls.some(c => c.type === "init_declarator");
    if (conValor && conParada) this.parada(d);
    for (const c of decls) {
      const v = m.porDecl && m.porDecl.get(c.id);
      if (!v) continue;   // una declaración de función
      if (c.type === "init_declarator") {
        this.inicializa(v.dir, v.tipo, c.childForFieldName("value"));
      }
      ambito.set(v.nombre, v);
    }
  }

  // Guarda un valor en una dirección: un escalar se convierte a su tipo; un struct se copia entero,
  // relleno incluido (con lo que hubiera en él)
  guarda(dir, t, x) {
    const tb = sinConst(t);
    if (tb.k === "struct") {
      if (sinConst(x.t).k !== "struct" || x.t.tam !== tb.tam) throw new NoSoportado("asignar un " + x.t.nombre + " a un " + t.nombre);
      this.mem.copia(dir, x.v, x.def);
      return x;
    }
    if (sinConst(x.t).k === "struct") throw new NoSoportado("convertir un struct");
    const v = convierte(x.v, x.t, tb);
    if (tb.k === "real" && x.lit && x.t.k !== "real" && v !== 0) this.constanteReal(tb.tam);
    this.mem.escribeValor(dir, tb, v);
    if (tb.k === "ptr" && this.funcionEn.has(Number(v))) this.mem.marcaFuncion(dir);
    if (tb.k === "ptr" && STD_DE.has(Number(v))) throw new NoSoportado("guardar " + STD_DE.get(Number(v)) + " en una variable (su dirección está en la biblioteca de C)");
    return valor(tb, v);
  }

  // Escribe el valor inicial de una variable (o de un trozo de ella)
  inicializa(dir, t, val) {
    const tb = sinConst(t);
    if (tb.k === "arr") {
      if (val.type === "string_literal" || val.type === "concatenated_string") {
        const bytes = this.bytesLiteral(val);
        const todo = new Uint8Array(tb.tam);
        todo.set(bytes.slice(0, tb.tam));
        this.mem.escribe(dir, todo);
        return;
      }
      if (val.type !== "initializer_list") throw new NoSoportado("este valor inicial de un array", linea(val));
      const elems = val.namedChildren.filter(c => c.type !== "comment");
      if (elems.length < tb.n || sinConst(tb.de).k !== "struct") this.mem.escribe(dir, new Uint8Array(tb.tam));   // lo que no se da, a cero
      if (elems.some(e => e.type === "initializer_pair")) throw new NoSoportado("valores iniciales con nombre ([i] = …)", linea(val));
      elems.forEach((e, i) => { if (i < tb.n) this.inicializa(dir + i * tb.de.tam, tb.de, e); });
      return;
    }
    if (tb.k === "struct" && val.type === "initializer_list") {
      // GCC pone a cero el struct entero (relleno incluido) si faltan campos; si están todos, escribe
      // solo los campos, y el relleno se queda con lo que hubiera
      const elems = val.namedChildren.filter(c => c.type !== "comment");
      const nombrados = elems.some(e => e.type === "initializer_pair");
      if (nombrados || elems.length < tb.campos.length || tb.union) this.mem.escribe(dir, new Uint8Array(tb.tam));
      let i = 0;
      for (const e of elems) {
        let campo, v = e;
        if (e.type === "initializer_pair") {
          const ds = e.childrenForFieldName("designator");
          if (ds.length !== 1 || ds[0].type !== "field_designator") throw new NoSoportado("este valor inicial con nombre", linea(e));
          const nom = ds[0].namedChildren[0].text;
          i = tb.campos.findIndex(c => c.nombre === nom);
          if (i < 0) throw new NoSoportado("el campo " + nom, linea(e));
          v = e.childForFieldName("value");
        }
        campo = tb.campos[i++];
        if (!campo) throw new NoSoportado("más valores que campos", linea(e));
        this.inicializa(dir + campo.desp, campo.tipo, v);
        if (tb.union) break;
      }
      return;
    }
    if (val.type === "initializer_list") {
      const e = val.namedChildren[0];
      if (!e) { this.mem.escribe(dir, new Uint8Array(tb.tam)); return; }
      return this.inicializa(dir, t, e);
    }
    this.guarda(dir, tb, this.evalua(val));
  }

  busca(nombre, nodo) {
    const m = this.marco();
    if (m) for (let i = m.ambitos.length - 1; i >= 0; i--) if (m.ambitos[i].has(nombre)) return m.ambitos[i].get(nombre);
    return (this.globalesPorNombre && this.globalesPorNombre.get(nombre)) || null;   // las globales, fuera de la pila
  }

  // ── las expresiones ──
  izquierdo(n) {   // la dirección y el tipo de algo que se puede asignar
    switch (n.type) {
      case "identifier": {
        const v = this.busca(n.text, n);
        if (!v) throw new NoSoportado("el nombre " + n.text, linea(n));
        return { dir: v.dir, t: v.tipo };
      }
      case "parenthesized_expression": return this.izquierdo(n.namedChildren[0]);
      case "pointer_expression": {
        if (n.child(0).type !== "*") break;
        const p = this.evalua(n.childForFieldName("argument"));
        if (p.t.k !== "ptr") throw new ErrorEjecucion("* de algo que no es un puntero", linea(n));
        return { dir: Number(p.v), t: p.t.a };
      }
      case "field_expression": {
        const op = n.childForFieldName("operator").type;
        let base, tipo;
        if (op === "->") {
          const p = this.evalua(n.childForFieldName("argument"));
          if (p.t.k !== "ptr") throw new NoSoportado("-> de algo que no es un puntero", linea(n));
          base = Number(p.v); tipo = sinConst(p.t.a);
        } else {
          const iz = this.izquierdo(n.childForFieldName("argument"));
          base = iz.dir; tipo = sinConst(iz.t);
        }
        if (tipo.k !== "struct" || !tipo.completo) throw new NoSoportado("un campo de " + tipo.nombre, linea(n));
        const campo = tipo.campos.find(c => c.nombre === n.childForFieldName("field").text);
        if (!campo) throw new NoSoportado("el campo " + n.childForFieldName("field").text, linea(n));
        return { dir: base + campo.desp, t: campo.tipo };
      }
      case "subscript_expression": {
        const a = this.evalua(n.childForFieldName("argument"));
        const i = this.evalua(n.childForFieldName("index"));
        const p = a.t.k === "ptr" ? a : i, k = a.t.k === "ptr" ? i : a;
        if (p.t.k !== "ptr") throw new NoSoportado("[] de algo que no es un puntero", linea(n));
        return { dir: Number(BigInt.asUintN(64, p.v + convierte(k.v, k.t, T.long) * BigInt(p.t.a.tam))), t: p.t.a };
      }
    }
    throw new NoSoportado("asignar a " + n.type, linea(n));
  }

  evalua(n) {
    switch (n.type) {
      case "number_literal": {
        const x = numero(n.text, linea(n));
        if (x.t.k === "real" && x.v !== 0) this.constanteReal(x.t.tam);
        return Object.assign(x, { lit: true });
      }
      case "char_literal": {
        const bytes = [];
        for (const c of n.namedChildren) {
          if (c.type === "character") bytes.push(...utf8.encode(c.text));
          else if (c.type === "escape_sequence") bytes.push(...escape(c.text));
        }
        if (bytes.length !== 1) throw new NoSoportado("caracteres de más de un byte", linea(n));
        return valor(T.int, BigInt(bytes[0] >= 128 ? bytes[0] - 256 : bytes[0]));
      }
      case "true": return valor(T._Bool, 1n);
      case "false": return valor(T._Bool, 0n);
      case "string_literal": case "concatenated_string": {
        const dir = this.literales.get(hex(this.bytesLiteral(n)));
        return valor(puntero(T.char), BigInt(dir));
      }
      case "parenthesized_expression": return this.evalua(n.namedChildren[0]);
      case "identifier": {
        const v = this.busca(n.text, n);
        if (!v) {
          if (this.enumeradores.has(n.text)) return valor(T.int, this.enumeradores.get(n.text));
          if (STD[n.text] && this.incluidos.has("stdio.h")) return valor(puntero(TIPO_FILE), BigInt(STD[n.text]));
          if (this.funciones.has(n.text)) { const f = this.funciones.get(n.text); return valor(puntero(f.tipo), BigInt(this.dirFuncion.get(f.nombre))); }
          throw new NoSoportado("el nombre " + n.text, linea(n));
        }
        return this.lee(v.dir, v.tipo);
      }
      case "pointer_expression": {
        if (n.child(0).type === "&") {
          const arg = n.childForFieldName("argument");
          if (arg.type === "identifier" && !this.busca(arg.text) && this.funciones.has(arg.text)) return this.evalua(arg);   // &f es f
          const iz = this.izquierdo(arg);
          return valor(puntero(iz.t), BigInt(iz.dir));
        }
        const iz = this.izquierdo(n);
        return this.lee(iz.dir, iz.t);
      }
      case "subscript_expression": case "field_expression": { const iz = this.izquierdo(n); return this.lee(iz.dir, iz.t); }
      case "assignment_expression": return this.asigna(n);
      case "update_expression": {
        const op = n.child(0).type === "++" || n.child(0).type === "--" ? n.child(0).type : n.child(1).type;
        const prefijo = n.child(0).type === op;
        const iz = this.izquierdo(n.childForFieldName("argument"));
        const antes = this.lee(iz.dir, iz.t);
        const nuevo = this.binaria(op === "++" ? "+" : "-", antes, valor(T.int, 1n), n);
        const guardado = this.guarda(iz.dir, iz.t, nuevo);
        return prefijo ? guardado : antes;
      }
      case "binary_expression": {
        const op = n.childForFieldName("operator").type;
        if ((op === "&&" || op === "||") && n.startPosition.row !== n.endPosition.row && !descendientes(n, "call_expression").length &&
            !enLogica(n))
          return valor(T.int, this.logicaEnLineas(n) ? 1n : 0n);
        if (op === "&&" || op === "||") {
          const a = verdad(this.evalua(n.childForFieldName("left")));
          if (op === "&&" && !a) return valor(T.int, 0n);
          if (op === "||" && a) return valor(T.int, 1n);
          return valor(T.int, verdad(this.evalua(n.childForFieldName("right"))) ? 1n : 0n);
        }
        return this.binaria(op, this.evalua(n.childForFieldName("left")), this.evalua(n.childForFieldName("right")), n);
      }
      case "unary_expression": {
        const op = n.child(0).type, a = this.evalua(n.childForFieldName("argument"));
        if (op === "!") return valor(T.int, verdad(a) ? 0n : 1n);
        if (op === "-") {
          const t = promueve(a.t);
          if (t.k === "real") this.constanteReal(16);   // xorpd con una máscara de signo
          return valor(t, convierte(t.k === "real" ? -a.v : -convierte(a.v, a.t, t), t, t));
        }
        if (op === "+") { const t = promueve(a.t); return valor(t, convierte(a.v, a.t, t)); }
        if (op === "~") { const t = promueve(a.t); return valor(t, convierte(~convierte(a.v, a.t, t), t, t)); }
        throw new NoSoportado("el operador " + op, linea(n));
      }
      case "conditional_expression": {
        const c = verdad(this.evalua(n.childForFieldName("condition")));
        const a = n.childForFieldName("consequence"), b = n.childForFieldName("alternative");
        const x = this.evalua(c ? a : b);
        // el tipo del resultado: el común de las dos ramas (sin evaluar la otra)
        const otro = this.tipoDe(c ? b : a);
        if (esAritmetico(x.t) && otro && esAritmetico(otro)) { const t = comun(x.t, otro); return valor(t, convierte(x.v, x.t, t)); }
        return x;
      }
      case "cast_expression": {
        const t = this.tipoNombre(n.childForFieldName("type"));
        const x = this.evalua(n.childForFieldName("value"));
        if (x.t.k === "ptr" && this.funcionEn.has(Number(x.v)) && t.k !== "ptr" && t.k !== "void")
          throw new NoSoportado("la dirección de una función como número (el laboratorio no sabe dónde queda el código)", linea(n));
        return valor(t, convierte(x.v, x.t, t));
      }
      case "sizeof_expression": {
        const tn = n.childForFieldName("type");
        const t = tn ? this.tipoNombre(tn) : this.tipoDe(n.childForFieldName("value"));
        return valor(TYPEDEFS.size_t, BigInt(t.tam));
      }
      case "comma_expression": { this.evalua(n.childForFieldName("left")); return this.evalua(n.childForFieldName("right")); }
      case "call_expression": return this.llamada(n);
      case "null": return valor(puntero(T.void), 0n);
      default: throw new NoSoportado("la expresión " + n.type, linea(n));
    }
  }

  // Una condición con && y || repartida en varias líneas, como la recorre gdb: GCC pone el cálculo de
  // cada operando en su línea y el salto que lo comprueba en la del && o || que lo une, así que gdb se
  // para cada vez que cambia de línea (9, 10, 9, 10…)
  logicaEnLineas(n) {
    const m = this.marco();
    const en = nodo => { if (linea(nodo) !== m.linea) this.parada(nodo, { forzar: true }); };
    const logico = x => x.type === "binary_expression" && ["&&", "||"].includes(x.childForFieldName("operator").type);
    const sinParentesis = x => (x.type === "parenthesized_expression" ? sinParentesis(x.namedChildren[0]) : x);
    const operando = (x, padre) => {
      const y = sinParentesis(x);
      if (logico(y)) return recorre(y);
      en(y.type === "binary_expression" ? y.childForFieldName("operator") : y);
      const r = verdad(this.evalua(y));
      en(padre.childForFieldName("operator"));
      return r;
    };
    const recorre = x => {
      const op = x.childForFieldName("operator").type;
      const a = operando(x.childForFieldName("left"), x);
      if (op === "&&" ? !a : a) return a;
      return operando(x.childForFieldName("right"), x);
    };
    return recorre(n);
  }

  lee(dir, t) {
    const tb = sinConst(t);
    if (tb.k === "arr") return valor(puntero(tb.de), BigInt(dir));
    if (tb.k === "fun") return valor(puntero(tb), BigInt(dir));   // *f, con f un puntero a función: la función misma
    if (tb.k === "struct") return { t: tb, v: this.mem.lee(dir, tb.tam), def: this.mem.leeDef(dir, tb.tam) };
    return valor(tb, this.mem.leeValor(dir, tb));
  }

  // El tipo de una expresión, sin evaluarla (para sizeof y el ?:)
  tipoDe(n) {
    switch (n.type) {
      case "number_literal": return numero(n.text, linea(n)).t;
      case "char_literal": return T.int;
      case "true": case "false": return T._Bool;
      case "parenthesized_expression": return this.tipoDe(n.namedChildren[0]);
      case "identifier": {
        const v = this.busca(n.text, n);
        if (!v && this.funciones.has(n.text)) return this.funciones.get(n.text).tipo;
        if (!v && STD[n.text]) return puntero(TIPO_FILE);
        if (!v) throw new NoSoportado("el nombre " + n.text, linea(n));
        return v.tipo;
      }
      case "pointer_expression": {
        const a = this.tipoDe(n.childForFieldName("argument"));
        if (n.child(0).type === "&") return puntero(a);
        const b = sinConst(a);
        return b.k === "ptr" ? b.a : b.k === "arr" ? b.de : (() => { throw new NoSoportado("* de " + a.nombre, linea(n)); })();
      }
      case "subscript_expression": {
        const a = sinConst(this.tipoDe(n.childForFieldName("argument")));
        return a.k === "ptr" ? a.a : a.k === "arr" ? a.de : sinConst(this.tipoDe(n.childForFieldName("index"))).a;
      }
      case "string_literal": case "concatenated_string": return array(T.char, this.bytesLiteral(n).length);
      case "field_expression": {
        let a = sinConst(this.tipoDe(n.childForFieldName("argument")));
        if (n.childForFieldName("operator").type === "->") a = sinConst(a.a);
        const c = (a.campos || []).find(c => c.nombre === n.childForFieldName("field").text);
        if (!c) throw new NoSoportado("el campo " + n.childForFieldName("field").text, linea(n));
        return c.tipo;
      }
      case "binary_expression": {
        const op = n.childForFieldName("operator").type;
        if (["&&", "||", "==", "!=", "<", ">", "<=", ">="].includes(op)) return T.int;
        const a = this.tipoDe(n.childForFieldName("left")), b = this.tipoDe(n.childForFieldName("right"));
        if (op === "<<" || op === ">>") return promueve(a);
        // aritmética de punteros: puntero ± entero es un puntero; puntero − puntero, un ptrdiff_t
        const ap = sinConst(a).k === "ptr" || sinConst(a).k === "arr", bp = sinConst(b).k === "ptr" || sinConst(b).k === "arr";
        const decae = t => (sinConst(t).k === "arr" ? puntero(sinConst(t).de) : t);
        if (ap && bp && op === "-") return TYPEDEFS.ptrdiff_t;
        if (ap && (op === "+" || op === "-")) return decae(a);
        if (bp && op === "+") return decae(b);
        return comun(a, b);
      }
      case "unary_expression": return n.child(0).type === "!" ? T.int : promueve(this.tipoDe(n.childForFieldName("argument")));
      case "cast_expression": return this.tipoNombre(n.childForFieldName("type"));
      case "assignment_expression": return this.tipoDe(n.childForFieldName("left"));
      case "update_expression": return this.tipoDe(n.childForFieldName("argument"));
      case "sizeof_expression": return TYPEDEFS.size_t;
      case "conditional_expression": return comun(this.tipoDe(n.childForFieldName("consequence")), this.tipoDe(n.childForFieldName("alternative")));
      case "call_expression": {
        const f = this.funciones.get(n.childForFieldName("function").text);
        if (f) return f.tipo.ret;
        // sin ejecutar, de una función de la biblioteca que no conoce no se sabe qué devuelve
        if (this.estricto && !TIPO_DEVUELTO[n.childForFieldName("function").text] && !DEVUELVE_INT.has(n.childForFieldName("function").text))
          throw new NoSoportado("lo que devuelve " + n.childForFieldName("function").text, linea(n));
        return TIPO_DEVUELTO[n.childForFieldName("function").text] || T.int;
      }
      default: throw new NoSoportado("el tipo de " + n.type, linea(n));
    }
  }

  // lo que GCC se salta al recuperarse de un error de sintaxis
  saltado(n) { return (this.saltados || []).some(([a, b]) => n.startIndex >= a && n.endIndex <= b); }

  // ── sin ejecutar (para los avisos de GCC): las variables de cada función, a qué se refiere cada
  // nombre y el tipo de cada expresión ──
  variablesDe(fn) {
    this._variables ||= new Map();
    if (this._variables.has(fn.id)) return this._variables.get(fn.id);
    const out = [];
    let fd = fn.childForFieldName("declarator");
    while (fd && fd.type !== "function_declarator") fd = fd.childForFieldName("declarator");
    if (fd) for (const p of fd.childForFieldName("parameters").namedChildren) {
      if (p.type !== "parameter_declaration" || !p.childForFieldName("declarator")) continue;
      try {
        const r = this.declarador(p.childForFieldName("declarator"), this.tipoBase(p.childForFieldName("type"), p));
        let t = arregla(r.tipo);
        const eraArray = t.k === "arr";
        if (t.k === "arr") t = puntero(t.de);
        if (t.k === "fun") t = puntero(t);
        if (r.nombre) out.push({ nombre: r.nombre, tipo: t, nodoNombre: r.nodo, declaracion: p, decl: p, param: true, eraArray, ambito: null, indice: p.startIndex });
      } catch (e) { if (!(e instanceof NoSoportado)) throw e; }
    }
    for (const d of descendientes(fn.childForFieldName("body"), "declaration")) {
      let bt;
      try { bt = this.tipoBase(d.childForFieldName("type"), d); } catch (e) { if (e instanceof NoSoportado) continue; throw e; }
      for (const c of d.childrenForFieldName("declarator")) {
        try {
          const r = this.declarador(c, bt);
          const t = arregla(r.tipo, c.type === "init_declarator" ? c.childForFieldName("value") : null, this);
          if (t.k === "fun") continue;
          out.push({ nombre: r.nombre, tipo: t, nodoNombre: r.nodo, decl: c, declaracion: d, ambito: ambitoDe(d), indice: c.startIndex, static: esStatic(d), local: true });
        } catch (e) { if (!(e instanceof NoSoportado)) throw e; }
      }
    }
    this._variables.set(fn.id, out);
    return out;
  }

  buscaSinEjecutar(nombre, nodo) {
    let f = nodo;
    while (f && f.type !== "function_definition") f = f.parent;
    if (f) {
      let mejor = null;
      for (const v of this.variablesDe(f))
        if (v.nombre === nombre && (v.param || ((!v.ambito || dentro(nodo, v.ambito)) && v.indice < nodo.startIndex)) && (!mejor || v.indice > mejor.indice)) mejor = v;
      if (mejor) return mejor;
    }
    const g = this.globalesPorNombre && this.globalesPorNombre.get(nombre);
    return g ? { nombre, tipo: g.tipo, global: true, static: true } : null;
  }

  tipoSinEjecutar(n) {
    const v = Object.create(this);
    v.busca = (nombre, nodo) => this.buscaSinEjecutar(nombre, nodo);
    v.estricto = true;
    try { return v.tipoDe(n); } catch (e) { return null; }
  }

  valorEnum(n) {
    if (n.type === "identifier" && this.enumeradores.has(n.text)) return this.enumeradores.get(n.text);
    try { return numero(n.text, linea(n)).v; } catch (e) { return null; }
  }

  tipoNombre(n) {   // type_descriptor
    const base = this.tipoBase(n.childForFieldName("type"), n);
    const d = n.childForFieldName("declarator");
    if (!d) return base;
    return arregla(this.declarador(d, base).tipo);
  }

  asigna(n) {
    const op = n.childForFieldName("operator").type;
    const iz = this.izquierdo(n.childForFieldName("left"));
    let x = this.evalua(n.childForFieldName("right"));
    if (op !== "=") {
      const antes = this.lee(iz.dir, iz.t);
      x = this.binaria(op.slice(0, -1), antes, x, n);
    }
    return this.guarda(iz.dir, iz.t, x);
  }

  binaria(op, a, b, n) {
    if (a.t.k === "ptr" || b.t.k === "ptr") return this.binariaPunteros(op, a, b, n);
    if (op === "<<" || op === ">>") {
      const t = promueve(a.t);
      const x = convierte(a.v, a.t, t), k = Number(convierte(b.v, b.t, T.long));
      if (k < 0 || k >= t.tam * 8) {
        const constante = m => m && ["number_literal", "char_literal"].includes(m.type);
        if (n.type === "binary_expression" && constante(n.childForFieldName("left")) && constante(n.childForFieldName("right")))
          throw new NoSoportado("un desplazamiento constante fuera de rango (GCC lo resuelve al compilar)", linea(n));
      }
      const km = BigInt(k & (t.tam * 8 - 1));   // la instrucción shl/sar de x86 solo mira los bits bajos de la cuenta
      return valor(t, convierte(op === "<<" ? x << km : x >> km, t, t));
    }
    const t = comun(a.t, b.t);
    const x = convierte(a.v, a.t, t), y = convierte(b.v, b.t, t);
    if (t.k === "real") for (const [o, v] of [[a, x], [b, y]]) if (o.lit && o.t.k !== "real" && v !== 0) this.constanteReal(t.tam);
    if (["==", "!=", "<", ">", "<=", ">="].includes(op)) {
      const r = { "==": x === y, "!=": x !== y, "<": x < y, ">": x > y, "<=": x <= y, ">=": x >= y }[op];
      return valor(T.int, r ? 1n : 0n);
    }
    if (t.k === "real") {
      let r;
      switch (op) {
        case "+": r = x + y; break; case "-": r = x - y; break; case "*": r = x * y; break; case "/": r = x / y; break;
        default: throw new NoSoportado("el operador " + op + " con reales", linea(n));
      }
      return valor(t, t.tam === 4 ? Math.fround(r) : r);
    }
    let r;
    switch (op) {
      case "+": r = x + y; break; case "-": r = x - y; break; case "*": r = x * y; break;
      case "/": case "%":
        if (y === 0n) throw new Senal("SIGFPE");
        if (t.sig && y === -1n && x === -(1n << BigInt(t.tam * 8 - 1))) throw new Senal("SIGFPE");
        r = op === "/" ? x / y : x % y; break;
      case "&": r = x & y; break; case "|": r = x | y; break; case "^": r = x ^ y; break;
      default: throw new NoSoportado("el operador " + op, linea(n));
    }
    return valor(t, convierte(r, t, t));
  }

  binariaPunteros(op, a, b, n) {
    const tam = p => { const d = sinConst(p.t.a); return BigInt(d.k === "void" ? 1 : d.tam); };
    const u = x => (x.t.k === "ptr" ? BigInt.asUintN(64, x.v) : BigInt.asUintN(64, convierte(x.v, x.t, T.long)));
    if (["==", "!=", "<", ">", "<=", ">="].includes(op)) {
      const x = u(a), y = u(b);
      const r = { "==": x === y, "!=": x !== y, "<": x < y, ">": x > y, "<=": x <= y, ">=": x >= y }[op];
      return valor(T.int, r ? 1n : 0n);
    }
    if (op === "-" && a.t.k === "ptr" && b.t.k === "ptr") return valor(T.long, BigInt.asIntN(64, a.v - b.v) / tam(a));
    if (op === "+" || op === "-") {
      const p = a.t.k === "ptr" ? a : b, k = a.t.k === "ptr" ? b : a;
      if (op === "-" && p !== a) throw new NoSoportado("número − puntero", linea(n));
      const d = convierte(k.v, k.t, T.long) * tam(p);
      return valor(p.t, BigInt.asUintN(64, op === "+" ? p.v + d : p.v - d));
    }
    throw new NoSoportado("el operador " + op + " con punteros", linea(n));
  }

  llamada(n) {
    const fn = n.childForFieldName("function");
    const nodosArg = n.childForFieldName("arguments").namedChildren.filter(c => c.type !== "comment");
    if (fn.type !== "identifier" || this.busca(fn.text)) {
      // a través de un puntero a función: f(5), ops[i].hace(a, b), (*f)(3)
      const p = this.evalua(fn);
      const args = this.argumentos(nodosArg);
      this.otraLinea(n);
      if (p.t.k !== "ptr" || sinConst(p.t.a).k !== "fun") throw new NoSoportado("llamar a algo que no es una función", linea(n));
      if (p.v === 0n) throw new Senal("SIGSEGV");
      const f = this.funcionEn.get(Number(p.v));
      if (!f) throw new NoSoportado("llamar a una función de la biblioteca a través de un puntero", linea(n));
      return this.llama(f, args, n) || valor(T.int, 0n);
    }
    const nombre = fn.text;
    const f = this.funciones.get(nombre);
    if (!f && nombre === "printf" && nodosArg[0] && (nodosArg[0].type === "string_literal" || nodosArg[0].type === "concatenated_string")) {
      // GCC cambia estos printf por puts o putchar: el texto puede no estar en .rodata tal cual
      const fmt = this.bytesLiteral(nodosArg[0]).slice(0, -1);
      const args = [valor(puntero(T.char), 0n), ...this.argumentos(nodosArg.slice(1))];
      this.otraLinea(n);
      return this.biblioteca(nombre, args, Object.assign(Object.create(n), { formato: fmt, startPosition: n.startPosition }));
    }
    const args = this.argumentos(nodosArg);
    this.otraLinea(n);
    if (f) {
      const r = this.llama(f, args, n);
      return r || valor(T.int, 0n);
    }
    return this.biblioteca(nombre, args, n);
  }

  // GCC calcula los argumentos de una llamada de derecha a izquierda (se nota si llevan llamadas)
  // Una constante de coma flotante distinta de 0 la carga GCC de .rodata (0 se hace con pxor)
  constanteReal(alineacion) { this.alineaNecesaria = Math.max(this.alineaNecesaria, alineacion); }

  // De vuelta de una llamada en mitad de una sentencia que ocupa varias líneas: si la llamada siguiente
  // (del programa o de la biblioteca) está en otra línea, gdb se para en ella
  otraLinea(n) {
    const m = this.marco();
    if (m && m.volvio && linea(n) !== m.linea) this.parada(n, { forzar: true });
  }

  argumentos(nodos) {
    const out = new Array(nodos.length);
    for (let i = nodos.length - 1; i >= 0; i--) out[i] = this.evalua(nodos[i]);
    return out;
  }

  escribe(bytes) { for (const b of bytes) this.salida.push(b); }

  // malloc, calloc, realloc y free, con el montón de glibc (monton.mjs) y los eventos de la traza
  memoria(nombre, args) {
    this.monton();
    const n = a => Number(convierte(a.v, a.t, TYPEDEFS.size_t));
    const ptr = a => Number(convierte(a.v, a.t, puntero(T.void)));
    if (nombre === "free") {
      const p = ptr(args[0]);
      this.heap.free(p);
      if (this.bloques.has(p)) this.bloques.get(p).vivo = false;
      this.eventosMonton.push({ tipo: "free", dir: p });
      return valor(T.void, 0n);
    }
    let dir, tam, antes = null;
    if (nombre === "malloc") { tam = n(args[0]); dir = this.heap.malloc(tam); }
    else if (nombre === "calloc") { tam = n(args[0]) * n(args[1]); dir = this.heap.calloc(n(args[0]), n(args[1])); }
    else {
      antes = ptr(args[0]); tam = n(args[1]);
      dir = this.heap.realloc(antes, tam);
      if (this.bloques.has(antes) && dir !== 0 && dir !== antes) this.bloques.get(antes).vivo = false;
    }
    if (dir !== 0) {
      // si reutiliza la dirección de un bloque liberado, ocupa su puesto: los demás no se renumeran
      const orden = this.bloques.has(dir) ? this.bloques.get(dir).orden : this.bloques.size;
      this.bloques.set(dir, { tam, vivo: true, orden });
    }
    this.eventosMonton.push({ tipo: nombre, dir, tam, antes: nombre === "realloc" ? antes : null });
    return valor(puntero(T.void), BigInt(dir));
  }

  // Los bloques del montón, con el tipo de lo que hay dentro si algún puntero los señala (desde la pila
  // o desde otro bloque), como bloques_del_monton de rastro_gdb.py
  fotoMonton(pila, glob = []) {
    if (!this.bloques.size) return [];
    const tipos = new Map();
    const busca = v => {
      if (v.clase === "puntero" && this.bloques.has(v.valor) && v.tam_destino && !tipos.has(v.valor)) tipos.set(v.valor, v.tipoDestino);
      for (const p of [...(v.elementos || []), ...(v.campos || [])]) busca(p);
    };
    pila.forEach(m => m.variables.forEach(busca));
    glob.forEach(busca);
    const leidos = new Map();
    for (;;) {
      const nuevos = [...tipos.keys()].filter(d => !leidos.has(d) && this.bloques.get(d).vivo);
      if (!nuevos.length) break;
      for (const d of nuevos) {
        const t = tipos.get(d), cuantos = Math.min(Math.floor(this.bloques.get(d).tam / t.tam), 64);
        const els = [];
        for (let i = 0; i < cuantos; i++) els.push(this.describe(d + i * t.tam, t));
        leidos.set(d, { tipo: t.nombre, elementos: els });
        els.forEach(busca);
      }
    }
    return [...this.bloques.entries()].sort((a, b) => a[1].orden - b[1].orden).map(([dir, b]) => {
      const out = { dir, tam: b.tam, vivo: b.vivo };
      if (b.vivo) {
        const bytes = this.mem.lee(dir, b.tam), def = this.mem.leeDef(dir, b.tam);
        out.bytes = Array.from(bytes, (x, i) => def[i] ? x.toString(16).padStart(2, "0") : "??").join("");
        if (leidos.has(dir)) Object.assign(out, leidos.get(dir));
      }
      return out;
    });
  }

  palabraPila(dir, v) {
    const b = new Uint8Array(8);
    new DataView(b.buffer).setBigUint64(0, v, true);
    this.mem.escribe(dir, b);
  }

  // Una función de la biblioteca usa la pila por debajo de la de quien la llama, y deja sus restos:
  // lo que hubiera ahí ya no se sabe
  ensuciaPila() {
    const m = this.marco();
    if (!m) return;
    const rsp = m.marco - m.f.colocacion.tamMarco;
    if (rsp > this.bajo) this.mem.olvida(this.bajo, rsp - this.bajo);
    this.bajo = rsp;
  }

  biblioteca(nombre, args, n) {
    this.ensuciaPila();
    switch (nombre) {
      case "printf": {
        const fmt = n.formato || this.mem.cadena(Number(args[0].v));
        const bytes = this.printf(fmt, args.slice(1), n);
        this.escribe(bytes);
        return valor(T.int, BigInt(bytes.length));
      }
      case "puts": { const s = this.mem.cadena(Number(args[0].v)); this.escribe(s); this.escribe([10]); return valor(T.int, BigInt(s.length + 1)); }
      case "putchar": { const c = Number(convierte(args[0].v, args[0].t, T["unsigned char"])); this.escribe([c]); return valor(T.int, BigInt(c)); }
      case "exit": throw new Salida(Number(convierte(args[0].v, args[0].t, T.int)));
      case "malloc": case "calloc": case "realloc": case "free": return this.memoria(nombre, args);
      case "qsort": this.qsort(args, n); return valor(T.void, 0n);
      case "strdup": case "strndup": {   // malloc de la biblioteca: no es un malloc del programa (gdb no lo apunta)
        let t = this.mem.cadena(Number(args[0].v));
        if (nombre === "strndup") t = t.slice(0, Number(convierte(args[1].v, args[1].t, TYPEDEFS.size_t)));
        const p = this.monton().malloc(t.length + 1);
        this.mem.escribe(p, Uint8Array.from([...t, 0]));
        return valor(puntero(T.char), BigInt(p));
      }
      // <stdio.h>: archivos, entrada y salida (archivos.mjs)
      case "fopen": {
        const nom = this.decoder.decode(this.mem.cadena(Number(args[0].v))), modo = this.decoder.decode(this.mem.cadena(Number(args[1].v)));
        const dir = this.archivos.fopen(nom, modo);
        const ev = { tipo: "fopen", dir, nombre: nom, modo };
        if (!dir) ev.error = ERRORES[this.archivos.errno] || "error " + this.archivos.errno;
        this.eventosMonton.push(ev);
        this.nombresAbiertos = this.nombresAbiertos || new Map();
        if (dir) this.nombresAbiertos.set(dir, nom);
        return valor(puntero(TIPO_FILE), BigInt(dir));
      }
      case "fclose": {
        const dir = Number(args[0].v);
        this.eventosMonton.push({ tipo: "fclose", dir, nombre: this.nombresAbiertos?.get(dir) ?? null });
        this.nombresAbiertos?.delete(dir);
        return valor(T.int, BigInt(this.archivos.fclose(dir)));
      }
      case "fprintf": {
        const fmt = this.mem.cadena(Number(args[1].v));
        const bytes = this.printf(fmt, args.slice(2), n);
        this.archivos.escribe(this.flujoDe(args[0]), Uint8Array.from(bytes));
        return valor(T.int, BigInt(bytes.length));
      }
      case "fputs": { const t = this.mem.cadena(Number(args[0].v)); this.archivos.escribe(this.flujoDe(args[1]), t); return valor(T.int, 1n); }
      case "fputc": case "putc": {
        const c = Number(convierte(args[0].v, args[0].t, T["unsigned char"]));
        this.archivos.escribe(this.flujoDe(args[1]), Uint8Array.of(c));
        return valor(T.int, BigInt(c));
      }
      case "fwrite": {
        const tam = Number(convierte(args[1].v, args[1].t, TYPEDEFS.size_t)), k = Number(convierte(args[2].v, args[2].t, TYPEDEFS.size_t));
        if (!tam || !k) return valor(TYPEDEFS.size_t, 0n);
        const escritos = this.archivos.escribe(this.flujoDe(args[3]), this.mem.lee(Number(args[0].v), tam * k));
        return valor(TYPEDEFS.size_t, BigInt(Math.floor(escritos / tam)));
      }
      case "fread": {
        const tam = Number(convierte(args[1].v, args[1].t, TYPEDEFS.size_t)), k = Number(convierte(args[2].v, args[2].t, TYPEDEFS.size_t));
        if (!tam || !k) return valor(TYPEDEFS.size_t, 0n);
        const leidos = this.archivos.fread(this.flujoDe(args[3]), tam * k);
        if (leidos.length) this.mem.escribe(Number(args[0].v), leidos);
        return valor(TYPEDEFS.size_t, BigInt(Math.floor(leidos.length / tam)));
      }
      case "fgets": {
        const k = Number(convierte(args[1].v, args[1].t, T.int));
        const linea = this.archivos.fgets(this.flujoDe(args[2]), k);
        if (!linea) return valor(puntero(T.char), 0n);
        this.mem.escribe(Number(args[0].v), Uint8Array.from([...linea, 0]));
        return valor(puntero(T.char), args[0].v);
      }
      case "fgetc": case "getc": return valor(T.int, BigInt(this.archivos.fgetc(this.flujoDe(args[0]))));
      case "getchar": return valor(T.int, BigInt(this.archivos.fgetc("stdin")));
      case "ungetc": return valor(T.int, BigInt(this.archivos.ungetc(Number(convierte(args[0].v, args[0].t, T.int)), this.flujoDe(args[1]))));
      case "fscanf": case "scanf": case "sscanf": {
        let fuente, resto;
        if (nombre === "sscanf") {
          const t = this.mem.cadena(Number(args[0].v));
          let i = 0;
          fuente = { sig: () => (i < t.length ? t[i++] : -1), mira: () => (i < t.length ? t[i] : -1), devuelve: () => { i--; } };
          resto = args.slice(1);
        } else {
          const f = this.archivos.flujo(nombre === "scanf" ? "stdin" : this.flujoDe(args[0]), nombre);
          fuente = { sig: () => this.archivos.sig(f), mira: () => this.archivos.mira(f), devuelve: () => { f.rpos--; } };
          resto = nombre === "scanf" ? args : args.slice(1);
        }
        return valor(T.int, BigInt(this.escanea(this.mem.cadena(Number(resto[0].v)), resto.slice(1), fuente, n)));
      }
      case "fseek": {
        const off = Number(convierte(args[1].v, args[1].t, T.long)), desde = Number(convierte(args[2].v, args[2].t, T.int));
        return valor(T.int, BigInt(this.archivos.fseek(this.flujoDe(args[0]), off, desde)));
      }
      case "ftell": return valor(T.long, BigInt(this.archivos.ftell(this.flujoDe(args[0]))));
      case "rewind": { const f = this.flujoDe(args[0]); this.archivos.fseek(f, 0, 0); this.archivos.flujo(f, "rewind").error = false; return valor(T.void, 0n); }
      case "feof": return valor(T.int, this.archivos.flujo(this.flujoDe(args[0]), "feof").fin ? 1n : 0n);
      case "ferror": return valor(T.int, this.archivos.flujo(this.flujoDe(args[0]), "ferror").error ? 1n : 0n);
      case "fflush": {
        if (args[0].v === 0n) this.archivos.alSalir();
        else { const f = this.flujoDe(args[0]); if (typeof f === "number") this.archivos.vacia(this.archivos.flujo(f, "fflush")); }
        return valor(T.int, 0n);
      }
      case "perror": {
        const msg = ERRORES[this.archivos.errno] || "Unknown error " + this.archivos.errno;
        const s = args[0].v ? this.decoder.decode(this.mem.cadena(Number(args[0].v))) : "";
        this.escribe(utf8.encode((s ? s + ": " : "") + msg + "\n"));
        return valor(T.void, 0n);
      }
      case "bsearch": return this.bsearch(args, n);
      case "abs": { const x = convierte(args[0].v, args[0].t, T.int); return valor(T.int, convierte(x < 0n ? -x : x, T.int, T.int)); }
      case "labs": { const x = convierte(args[0].v, args[0].t, T.long); return valor(T.long, x < 0n ? -x : x); }
      case "strlen": return valor(TYPEDEFS.size_t, BigInt(this.mem.cadena(Number(args[0].v)).length));
      case "sqrt": return valor(T.double, Math.sqrt(Number(args[0].v)));
      case "fabs": return valor(T.double, Math.abs(Number(args[0].v)));
      case "floor": return valor(T.double, Math.floor(Number(args[0].v)));
      case "ceil": return valor(T.double, Math.ceil(Number(args[0].v)));
      case "round": { const x = Number(args[0].v); return valor(T.double, Math.sign(x) * Math.round(Math.abs(x))); }
      case "pow": return valor(T.double, Math.pow(Number(args[0].v), Number(args[1].v)));
      // <string.h>: trabajan con la memoria de verdad, así que un strcpy que se pasa pisa lo que haya al lado
      case "strcpy": case "strcat": {
        const d = Number(args[0].v), o = this.mem.cadena(Number(args[1].v));
        const ini = nombre === "strcat" ? d + this.mem.cadena(d).length : d;
        this.mem.escribe(ini, Uint8Array.from([...o, 0]));
        return valor(puntero(T.char), args[0].v);
      }
      case "strncpy": {
        const d = Number(args[0].v), o = this.mem.cadena(Number(args[1].v)), k = Number(args[2].v);
        const b = new Uint8Array(k); b.set(o.slice(0, k));
        this.mem.escribe(d, b);
        return valor(puntero(T.char), args[0].v);
      }
      case "strcmp": case "strncmp": {
        let a = this.mem.cadena(Number(args[0].v)), b = this.mem.cadena(Number(args[1].v));
        if (nombre === "strncmp") { const k = Number(args[2].v); a = a.slice(0, k); b = b.slice(0, k); }
        for (let i = 0; ; i++) {
          const x = i < a.length ? a[i] : 0, y = i < b.length ? b[i] : 0;
          if (x !== y || x === 0) return valor(T.int, BigInt(x - y));   // glibc devuelve la resta de los bytes
        }
      }
      case "strchr": case "strrchr": {
        const d = Number(args[0].v), t = this.mem.cadena(d), c = Number(convierte(args[1].v, args[1].t, T["unsigned char"]));
        const todo = [...t, 0];
        const i = nombre === "strchr" ? todo.indexOf(c) : todo.lastIndexOf(c);
        return valor(puntero(T.char), i < 0 ? 0n : BigInt(d + i));
      }
      case "memcpy": case "memmove": {
        this.mem.escribe(Number(args[0].v), this.mem.lee(Number(args[1].v), Number(args[2].v)));
        return valor(puntero(T.void), args[0].v);
      }
      case "memset": {
        this.mem.escribe(Number(args[0].v), new Uint8Array(Number(args[2].v)).fill(Number(args[1].v) & 0xff));
        return valor(puntero(T.void), args[0].v);
      }
      case "sprintf": case "snprintf": {
        const conTam = nombre === "snprintf";
        const fmt = this.mem.cadena(Number(args[conTam ? 2 : 1].v));
        const bytes = this.printf(fmt, args.slice(conTam ? 3 : 2), n);
        const d = Number(args[0].v), k = conTam ? Number(args[1].v) : bytes.length + 1;
        if (k > 0) this.mem.escribe(d, Uint8Array.from([...bytes.slice(0, k - 1), 0]));
        return valor(T.int, BigInt(bytes.length));
      }
      // <ctype.h>, con la configuración regional «C» (la de un programa que no llama a setlocale)
      case "isdigit": case "isalpha": case "isalnum": case "isspace": case "isupper": case "islower":
      case "ispunct": case "isxdigit": case "isprint": case "iscntrl": case "isgraph": {
        const c = Number(convierte(args[0].v, args[0].t, T.int));
        const ch = c >= 0 && c < 128 ? String.fromCharCode(c) : "";
        const r = { isdigit: /[0-9]/, isalpha: /[A-Za-z]/, isalnum: /[A-Za-z0-9]/, isspace: /[ \t\n\v\f\r]/, isupper: /[A-Z]/,
          islower: /[a-z]/, ispunct: /[!-\/:-@[-`{-~]/, isxdigit: /[0-9A-Fa-f]/, isprint: /[ -~]/, iscntrl: /[\x00-\x1f\x7f]/, isgraph: /[!-~]/ }[nombre].test(ch);
        // glibc devuelve el bit de su tabla, no 1
        const bit = { isupper: 256, islower: 512, isalpha: 1024, isdigit: 2048, isxdigit: 4096, isspace: 8192, isprint: 16384,
          isgraph: 32768, iscntrl: 2, ispunct: 4, isalnum: 8 }[nombre];
        return valor(T.int, r ? BigInt(bit) : 0n);
      }
      case "toupper": case "tolower": {
        const c = Number(convierte(args[0].v, args[0].t, T.int));
        const r = nombre === "toupper" ? (c >= 97 && c <= 122 ? c - 32 : c) : (c >= 65 && c <= 90 ? c + 32 : c);
        return valor(T.int, BigInt(r));
      }
      case "atoi": case "atol": {
        const t = new TextDecoder().decode(this.mem.cadena(Number(args[0].v)));
        const m = t.match(/^[ \t\n\v\f\r]*([+-]?\d+)/);
        const x = m ? BigInt(m[1]) : 0n;
        return nombre === "atoi" ? valor(T.int, BigInt.asIntN(32, x)) : valor(T.long, BigInt.asIntN(64, x));
      }
      default: throw new NoSoportado((HECHAS.has(nombre) ? "" : "la función ") + nombre, linea(n));
    }
  }

  // El comparador que recibe qsort o bsearch: una función del programa
  comparador(p, n) {
    const f = this.funcionEn.get(Number(p.v));
    if (!f) throw new NoSoportado(p.v === 0n ? "qsort sin comparador" : "un comparador que no es una función del programa", linea(n));
    return f;
  }

  // qsort de glibc 2.39 (stdlib/qsort.c): ordenación por mezcla (msort_with_tmp), con el búfer en la pila
  // de qsort_r si cabe en 1024 bytes. El comparador se llama desde msort_with_tmp, a la profundidad de
  // la recursión en la que mezcla; su marco queda 0x530 bytes por debajo de la pila de quien llamó a
  // qsort, y 0x70 más abajo por cada nivel (medido en las trazas del libro)
  qsort(args, n) {
    const base = Number(args[0].v), total = Number(convierte(args[1].v, args[1].t, TYPEDEFS.size_t));
    const s = Number(convierte(args[2].v, args[2].t, TYPEDEFS.size_t));
    const f = this.comparador(args[3], n);
    if (total <= 1) return;
    if (s > 32) throw new NoSoportado("qsort con elementos de más de 32 bytes (glibc los ordena por punteros)", linea(n));
    if (total * s > 1024) throw new NoSoportado("qsort de más de 1024 bytes (glibc pide memoria con malloc)", linea(n));
    const m = this.marco();
    const rsp = m.marco - m.f.colocacion.tamMarco;
    const rbpEn = nivel => rsp - 0x530 - 0x70 * nivel;
    const tipoArg = puntero(conConst(T.void));
    const compara = (a, b, nivel) => {
      const r = this.llama(f, [valor(tipoArg, BigInt(a)), valor(tipoArg, BigInt(b))], n, { marco: rbpEn(nivel), libc: "qsort_r" });
      return r ? convierte(r.v, r.t, T.int) : 0n;
    };
    const msort = (b, k, nivel) => {
      // el marco de msort_with_tmp a esta profundidad pisa lo que hubiera ahí (el de un comparador de antes)
      this.mem.olvida(rbpEn(nivel) + 16, 0x70);
      if (k <= 1) return;
      let n1 = Math.floor(k / 2), n2 = k - n1;
      let b1 = b, b2 = b + n1 * s;
      msort(b1, n1, nivel + 1);
      msort(b2, n2, nivel + 1);
      const tmp = [];
      while (n1 > 0 && n2 > 0) {
        if (compara(b1, b2, nivel) <= 0n) { tmp.push([this.mem.lee(b1, s), this.mem.leeDef(b1, s)]); b1 += s; n1--; }
        else { tmp.push([this.mem.lee(b2, s), this.mem.leeDef(b2, s)]); b2 += s; n2--; }
      }
      for (let i = 0; i < n1; i++) tmp.push([this.mem.lee(b1 + i * s, s), this.mem.leeDef(b1 + i * s, s)]);
      tmp.forEach(([x, d], i) => this.mem.copia(b + i * s, x, d));
    };
    msort(base, total, 0);
  }

  // bsearch de glibc (bits/stdlib-bsearch.h): búsqueda binaria; el comparador recibe (clave, elemento) y
  // su marco queda 0x70 bytes por debajo de la pila de quien llamó a bsearch
  bsearch(args, n) {
    const clave = args[0].v, base = Number(args[1].v);
    let u = Number(convierte(args[2].v, args[2].t, TYPEDEFS.size_t));
    const s = Number(convierte(args[3].v, args[3].t, TYPEDEFS.size_t));
    const f = this.comparador(args[4], n);
    const m = this.marco();
    const rbp = m.marco - m.f.colocacion.tamMarco - 0x70;
    const tipoArg = puntero(conConst(T.void));
    let l = 0;
    while (l < u) {
      const i = Math.floor((l + u) / 2), p = base + i * s;
      const r = this.llama(f, [valor(tipoArg, clave), valor(tipoArg, BigInt(p))], n, { marco: rbp, libc: "bsearch" });
      const c = r ? convierte(r.v, r.t, T.int) : 0n;
      if (c < 0n) u = i;
      else if (c > 0n) l = i + 1;
      else return valor(puntero(T.void), BigInt(p));
    }
    return valor(puntero(T.void), 0n);
  }

  // Un FILE * de los argumentos: la dirección de uno abierto con fopen, o "stdin", "stdout", "stderr"
  flujoDe(a) { const v = Number(a.v); return STD_DE.get(v) ?? v; }

  // scanf de glibc (vfscanf), para lo que usa el libro: %d %i %u %x %o (con h, hh, l, ll, z), %f %lf
  // (y e g), %s, %c, %[…], %n y %%, con anchos y *. Devuelve cuántos guarda, o EOF (-1) si la entrada se
  // acaba antes de la primera conversión
  escanea(fmt, args, fuente, n) {
    let k = 0, guardados = 0, leidos = 0, fallo = false;
    const sig = () => { const c = fuente.sig(); if (c >= 0) leidos++; return c; };
    const devuelve = () => { fuente.devuelve(); leidos--; };
    const esEspacio = c => c === 32 || (c >= 9 && c <= 13);
    const saltaEspacios = () => { let c; while ((c = fuente.mira()) >= 0 && esEspacio(c)) sig(); return c; };
    const destino = () => { if (k >= args.length) throw new NoSoportado("scanf con menos argumentos que %", linea(n)); return Number(args[k++].v); };
    for (let i = 0; i < fmt.length && !fallo; i++) {
      const f = fmt[i];
      if (esEspacio(f)) { saltaEspacios(); continue; }
      if (f !== 37) {
        const c = fuente.mira();
        if (c < 0) { if (!guardados && !leidos) return -1; break; }
        if (c !== f) break;
        sig(); continue;
      }
      i++;
      let suprime = false, ancho = null, largo = "";
      if (fmt[i] === 42) { suprime = true; i++; }
      let a = ""; while (fmt[i] >= 48 && fmt[i] <= 57) a += String.fromCharCode(fmt[i++]);
      if (a) ancho = Number(a);
      while ("hlLzjt".includes(String.fromCharCode(fmt[i]))) largo += String.fromCharCode(fmt[i++]);
      const conv = String.fromCharCode(fmt[i]);
      if (conv === "%") { saltaEspacios(); if (fuente.mira() !== 37) break; sig(); continue; }
      if (conv === "n") { if (!suprime) this.guarda(destino(), T.int, valor(T.int, BigInt(leidos))); continue; }
      const max = ancho ?? Infinity;
      if ("cs[".indexOf(conv) < 0 || conv === "s") {
        const c = saltaEspacios();
        if (c < 0) { if (!guardados) return -1; break; }
      }
      if ("diuxXo".includes(conv)) {
        let t = "", c;
        const base = conv === "x" || conv === "X" ? 16 : conv === "o" ? 8 : conv === "i" ? 0 : 10;
        if (t.length < max && ((c = fuente.mira()) === 43 || c === 45)) t += String.fromCharCode(sig());
        const digito = (ch, b) => (b === 16 ? /[0-9a-fA-F]/ : b === 8 ? /[0-7]/ : /[0-9]/).test(ch);
        let b = base || 10;
        if (base === 0 && fuente.mira() === 48) { t += String.fromCharCode(sig()); b = 8; const x = fuente.mira(); if (x === 120 || x === 88) throw new NoSoportado("scanf %i con 0x", linea(n)); }
        while (t.length < max && (c = fuente.mira()) >= 0 && digito(String.fromCharCode(c), b)) t += String.fromCharCode(sig());
        const cifras = t.replace(/^[+-]/, "");
        if (!cifras.length) { fallo = true; break; }
        const neg = t.startsWith("-");
        let x = 0n; for (const ch of cifras) x = x * BigInt(b) + BigInt(parseInt(ch, b));
        if (neg) x = -x;
        if (!suprime) {
          const sinSigno = "uxXo".includes(conv);
          const tipo = { hh: sinSigno ? T["unsigned char"] : T["signed char"], h: sinSigno ? T["unsigned short"] : T.short, "": sinSigno ? T["unsigned int"] : T.int,
            l: sinSigno ? T["unsigned long"] : T.long, ll: sinSigno ? T["unsigned long long"] : T["long long"], z: TYPEDEFS.size_t, j: T.long, t: T.long }[largo];
          this.mem.escribeValor(destino(), tipo, BigInt.asUintN(tipo.tam * 8, x));
          guardados++;
        }
        continue;
      }
      if ("feEgGaA".includes(conv)) {
        let t = "", c;
        const toma = re => { while (t.length < max && (c = fuente.mira()) >= 0 && re.test(t + String.fromCharCode(c))) t += String.fromCharCode(sig()); };
        toma(/^[+-]?\d*\.?\d*$/);
        if (/\d/.test(t) && t.length < max && ((c = fuente.mira()) === 101 || c === 69)) {
          t += String.fromCharCode(sig());
          toma(/^[+-]?\d*\.?\d*[eE][+-]?\d*$/);
          if (!/[eE][+-]?\d+$/.test(t)) throw new NoSoportado("scanf con un número mal escrito tras la e", linea(n));
        }
        if (!/\d/.test(t)) { fallo = true; break; }
        if (!suprime) {
          const x = Number(t);
          if (largo === "l") this.mem.escribeValor(destino(), T.double, x);
          else if (largo === "") this.mem.escribeValor(destino(), T.float, Math.fround(x));
          else throw new NoSoportado("scanf %L" + conv, linea(n));
          guardados++;
        }
        continue;
      }
      if (conv === "s" || conv === "c" || conv === "[") {
        let acepta;
        if (conv === "s") acepta = c => !esEspacio(c);
        else if (conv === "c") acepta = () => true;
        else {
          let j = i + 1, niega = false;
          if (fmt[j] === 94) { niega = true; j++; }
          const set = new Set();
          if (fmt[j] === 93) { set.add(93); j++; }
          while (j < fmt.length && fmt[j] !== 93) {
            if (fmt[j + 1] === 45 && fmt[j + 2] !== 93 && j + 2 < fmt.length) { for (let x = fmt[j]; x <= fmt[j + 2]; x++) set.add(x); j += 3; }
            else set.add(fmt[j++]);
          }
          i = j;
          acepta = c => set.has(c) !== niega;
        }
        const lim = conv === "c" ? (ancho ?? 1) : max;
        const out = [];
        let c;
        while (out.length < lim && (c = fuente.mira()) >= 0 && acepta(c)) out.push(sig());
        if (!out.length) { if (c < 0 && !guardados) return -1; fallo = true; break; }
        if (conv === "c" && out.length < lim) { fallo = true; }
        if (!suprime) { this.mem.escribe(destino(), Uint8Array.from(conv === "c" ? out : [...out, 0])); guardados++; }
        continue;
      }
      throw new NoSoportado("scanf con %" + conv, linea(n));
    }
    return guardados;
  }

  // printf de glibc
  printf(fmt, args, n) {
    const out = [];
    let k = 0;
    const siguiente = () => { if (k >= args.length) throw new NoSoportado("printf con menos argumentos que %", linea(n)); return args[k++]; };
    for (let i = 0; i < fmt.length; i++) {
      if (fmt[i] !== 37) { out.push(fmt[i]); continue; }
      i++;
      const b = { menos: false, mas: false, espacio: false, cero: false, almohadilla: false };
      for (;;) {
        const c = String.fromCharCode(fmt[i]);
        if (c === "-") b.menos = true; else if (c === "+") b.mas = true; else if (c === " ") b.espacio = true;
        else if (c === "0") b.cero = true; else if (c === "#") b.almohadilla = true; else break;
        i++;
      }
      let ancho = null, prec = null;
      if (fmt[i] === 42) { ancho = Number(convierte(siguiente().v, T.int, T.int)); if (ancho < 0) { b.menos = true; ancho = -ancho; } i++; }
      else { let s = ""; while (fmt[i] >= 48 && fmt[i] <= 57) s += String.fromCharCode(fmt[i++]); if (s) ancho = Number(s); }
      if (fmt[i] === 46) {
        i++;
        if (fmt[i] === 42) { prec = Number(convierte(siguiente().v, T.int, T.int)); if (prec < 0) prec = null; i++; }
        else { let s = ""; while (fmt[i] >= 48 && fmt[i] <= 57) s += String.fromCharCode(fmt[i++]); prec = Number(s || "0"); }
      }
      let largo = "";
      while ("hlzjtL".includes(String.fromCharCode(fmt[i]))) largo += String.fromCharCode(fmt[i++]);
      const conv = String.fromCharCode(fmt[i]);
      let cuerpo = "", signo = "", prefijo = "";
      const bitsDe = { hh: 8, h: 16, "": 32, l: 64, ll: 64, z: 64, j: 64, t: 64 }[largo];
      if (conv === "%") { out.push(37); continue; }
      if ("di".includes(conv)) {
        const a = siguiente();
        const x = BigInt.asIntN(bitsDe, convierte(a.v, a.t, T.long));
        if (x < 0n) signo = "-"; else if (b.mas) signo = "+"; else if (b.espacio) signo = " ";
        cuerpo = (x < 0n ? -x : x).toString();
        if (prec !== null) { cuerpo = cuerpo.padStart(prec, "0"); if (prec === 0 && x === 0n) cuerpo = ""; }
      } else if ("uxXob".includes(conv) && conv !== "") {
        const a = siguiente();
        const x = BigInt.asUintN(bitsDe, convierte(a.v, a.t, T["unsigned long"]));
        cuerpo = x.toString(conv === "u" ? 10 : conv === "o" ? 8 : conv === "b" ? 2 : 16);
        if (conv === "X") cuerpo = cuerpo.toUpperCase();
        if (prec !== null) { cuerpo = cuerpo.padStart(prec, "0"); if (prec === 0 && x === 0n) cuerpo = ""; }
        if (b.almohadilla && x !== 0n) { if (conv === "b") prefijo = "0b"; if (conv === "x") prefijo = "0x"; if (conv === "X") prefijo = "0X"; if (conv === "o" && !cuerpo.startsWith("0")) cuerpo = "0" + cuerpo; }
      } else if ("feEgG".includes(conv) || conv === "F") {
        const a = siguiente();
        const x = Number(convierte(a.v, a.t, T.double));
        if (x < 0 || Object.is(x, -0)) signo = "-"; else if (b.mas) signo = "+"; else if (b.espacio) signo = " ";
        cuerpo = N.formatea(Math.abs(x), conv, prec, b);
        if (!Number.isFinite(x)) b.cero = false;
      } else if (conv === "c") {
        const a = siguiente();
        const bytes = [Number(convierte(a.v, a.t, T["unsigned char"]))];
        relleno(out, bytes, ancho, b.menos);
        continue;
      } else if (conv === "s") {
        const a = siguiente();
        if (a.v === 0n) { relleno(out, Array.from(utf8.encode("(null)")), ancho, b.menos); continue; }
        let s = this.mem.cadena(Number(a.v));
        if (prec !== null) s = s.slice(0, prec);
        relleno(out, Array.from(s), ancho, b.menos);
        continue;
      } else if (conv === "p") {
        const a = siguiente();
        if (this.funcionEn.has(Number(a.v))) throw new NoSoportado("escribir la dirección de una función (el laboratorio no sabe dónde queda su código)", linea(n));
        cuerpo = a.v === 0n ? "(nil)" : "0x" + BigInt.asUintN(64, a.v).toString(16);
      } else throw new NoSoportado("printf con %" + conv, linea(n));
      let texto;
      const total = signo.length + prefijo.length + cuerpo.length;
      if (ancho !== null && total < ancho && b.cero && !b.menos && (prec === null || "feEgG".includes(conv)))
        texto = signo + prefijo + "0".repeat(ancho - total) + cuerpo;
      else texto = signo + prefijo + cuerpo;
      relleno(out, Array.from(utf8.encode(texto)), ancho, b.menos);
    }
    return out;
  }
}

// Un error como lo escribe GCC: la función, la línea con el sitio señalado y, si la hay, la nota
// Los errores y avisos de GCC (avisos.mjs). Si algo falla al buscarlos, el laboratorio no se rompe:
// sin avisos, y de los errores, al menos dónde están
function mensajesGcc(prog, arbol, codigo, texto, errores) {
  try { return escribe(avisos(prog, arbol, codigo, texto, errores), codigo, texto); }
  catch (e) {
    if (!errores) return "";
    return errores.map(x => `programa.c:${linea(x.nodo)}:${x.nodo.startPosition.column + 1}: error: ` +
      (x.tipo === "implicita" ? `implicit declaration of function '${x.nombre}' [-Wimplicit-function-declaration]` : x.tipo === "nodeclarada" ? `'${x.nombre}' undeclared (first use in this function)` : `'${x.nombre}' is a pointer; did you mean to use '->'?`) + "\n").join("");
  }
}

// cómo nombra GCC lo que viene detrás de lo que falta: 'return' (una palabra), '}' token, numeric constant…
function delante(sig) {
  return !sig ? " at end of input" : sig.type === "number_literal" ? " before numeric constant" : sig.type === "string_literal" || sig.parent?.type === "string_literal" ? " before string constant"
    : /^[A-Za-z_]\w*$/.test(sig.text) ? ` before '${sig.text}'` : ` before '${sig.text}' token`;
}
// todos los nodos que faltan (MISSING), y si no hay nada más mal (ERROR)
function faltan(raiz) { const out = []; const v = n => { if (n.isMissing) out.push(n); for (const c of n.children) v(c); }; v(raiz); return out; }
function soloFaltan(raiz) { let ok = true; const v = n => { if (n.type === "ERROR") ok = false; else for (const c of n.children) v(c); }; v(raiz); return ok && faltan(raiz).length > 0; }

function mensajeGcc(codigo, e, soloCuerpo = false) {
  const lineas = codigo.split("\n");
  const num = n => String(n).padStart(5) + " | ";
  let f = e.nodo;
  while (f && f.type !== "function_definition") f = f.parent;
  const nombreF = f ? (descendientes(f.childForFieldName("declarator"), "identifier")[0] || {}).text : null;
  let m = soloCuerpo ? "" : (nombreF ? `programa.c: In function '${nombreF}':\n` : "") + `programa.c:${e.linea}:${e.col}: error: ${e.message}\n`;
  if (e.nodo) {
    m += num(e.linea) + (lineas[e.linea - 1] || "") + "\n";
    m += "      | " + " ".repeat(e.col - 1) + "^" + "~".repeat(Math.max(0, (e.ancho || 1) - 1)) + "\n";
    if (e.arreglo) m += "      | " + " ".repeat(e.col - 1) + e.arreglo + "\n";
    // GCC enseña también la línea de lo que viene detrás, marcado con ~ (y rellena hasta la columna del ^)
    const s = e.siguiente;
    if (s && s.startPosition.row + 1 > e.linea) {
      const c = s.startPosition.column + 1, w = s.endPosition.row === s.startPosition.row ? s.text.length : 1;
      m += num(s.startPosition.row + 1) + (lineas[s.startPosition.row] || "") + "\n";
      m += ("      | " + " ".repeat(c - 1) + "~".repeat(w)).padEnd(8 + Math.max(e.col, c - 1 + w), " ") + "\n";
    }
  }
  if (e.cabecera) {
    m += `programa.c:1:1: note: include '<${e.cabecera}>' or provide a declaration of '${e.funcion}'\n`;
    m += `  +++ |+#include <${e.cabecera}>\n` + num(1) + (lineas[0] || "") + "\n";
  }
  return m;
}

function siguienteHoja(raiz, desde) {
  let mejor = null;
  const visita = n => {
    if (n.endIndex <= desde || (mejor && n.startIndex >= mejor.startIndex)) return;
    if (!n.childCount) { if (!n.isMissing && n.startIndex >= desde && (!mejor || n.startIndex < mejor.startIndex)) mejor = n; return; }
    for (const c of n.children) visita(c);
  };
  visita(raiz);
  return mejor;
}

function relleno(out, bytes, ancho, izquierda) {
  const falta = ancho !== null ? ancho - bytes.length : 0;
  if (falta > 0 && !izquierda) for (let i = 0; i < falta; i++) out.push(32);
  out.push(...bytes);
  if (falta > 0 && izquierda) for (let i = 0; i < falta; i++) out.push(32);
}

// gdb escribe un double con sus cifras más cortas (sin .0 si es entero)
function gdbReal(x, tam) {
  if (!Number.isFinite(x)) return Number.isNaN(x) ? "nan(0x8000000000000)" : x > 0 ? "inf" : "-inf";
  const r = tam === 4 ? N.reprFloat(x) : N.reprPython(x);
  return r.replace(/\.0$/, "").replace(/\.0e/, "e");
}

// Un literal numérico de C: su valor y su tipo
function numero(texto, l) {
  let t = texto.replace(/'/g, "");
  // tree-sitter-c lee «-3.99» como un solo literal: es el menos unario aplicado al número
  if (/^[-+]/.test(t)) {
    const x = numero(t.slice(1), l);
    if (t[0] === "+") { const p = promueve(x.t); return valor(p, convierte(x.v, x.t, p)); }
    const p = promueve(x.t);
    return valor(p, p.k === "real" ? -x.v : convierte(-convierte(x.v, x.t, p), p, p));
  }
  if (/^0[xX][0-9a-fA-F]*\.|^\d*\.\d*|[eE][+-]?\d|^0[xX].*[pP]/.test(t) && !/^0[xX][0-9a-fA-F]+[uUlL]*$/.test(t)) {
    if (/[fF]$/.test(t)) return valor(T.float, Math.fround(Number(t.slice(0, -1))));
    if (/[lL]$/.test(t)) throw new NoSoportado("long double", l);
    return valor(T.double, Number(t));
  }
  const suf = (t.match(/[uUlL]+$/) || [""])[0].toLowerCase();
  t = t.slice(0, t.length - suf.length);
  let v;
  if (/^0[xX]/.test(t)) v = BigInt(t);
  else if (/^0[bB]/.test(t)) v = BigInt(t);
  else if (/^0\d/.test(t)) v = BigInt("0o" + t.slice(1));
  else v = BigInt(t);
  const decimal = !/^0[xXbB]|^0\d/.test(t);
  const u = suf.includes("u"), ls = (suf.match(/l/g) || []).length;
  const cabe = (tt) => v <= (tt.sig ? (1n << BigInt(tt.tam * 8 - 1)) - 1n : (1n << BigInt(tt.tam * 8)) - 1n);
  const candidatos = [];
  if (ls === 0) candidatos.push(...(u ? [T["unsigned int"], T["unsigned long"]] : decimal ? [T.int, T.long] : [T.int, T["unsigned int"], T.long, T["unsigned long"]]));
  else if (ls === 1) candidatos.push(...(u ? [T["unsigned long"]] : decimal ? [T.long] : [T.long, T["unsigned long"]]));
  else candidatos.push(...(u ? [T["unsigned long long"]] : decimal ? [T["long long"]] : [T["long long"], T["unsigned long long"]]));
  for (const c of candidatos) if (cabe(c)) return valor(c, v);
  return valor(T["unsigned long"], BigInt.asUintN(64, v));
}

function escape(s) {
  const simple = { n: 10, t: 9, r: 13, "0": 0, "\\": 92, "'": 39, '"': 34, a: 7, b: 8, f: 12, v: 11, "?": 63, e: 27 };
  const c = s[1];
  if (c === "x") return [parseInt(s.slice(2), 16) & 0xff];
  if (/[0-7]/.test(c)) return [parseInt(s.slice(1), 8) & 0xff];
  if (c === "u" || c === "U") return Array.from(utf8.encode(String.fromCodePoint(parseInt(s.slice(2), 16))));
  if (c in simple) return [simple[c]];
  return [c.charCodeAt(0)];
}

// Una declaración de array sin tamaño toma el de su lista de valores
function arregla(t, valor, prog) {
  if (t && t.pendienteArray) {
    const de = arregla(t.de);
    let n = t.n;
    if (n === null && valor) {
      if (valor.type === "initializer_list") n = valor.namedChildren.length;
      else if (valor.type === "string_literal" || valor.type === "concatenated_string") n = prog.bytesLiteral(valor).length;
    }
    return array(de, n ?? 0);   // la alineación es la del elemento (a 16 solo como variable local: colocacion)
  }
  return t;
}

function ambitoDe(decl) {
  // el bloque donde se declara: un for (si es su primera parte) o un bloque { }; null si es el cuerpo de la función
  let p = decl.parent;
  if (p.type === "for_statement") return p;
  while (p && p.type !== "compound_statement") p = p.parent;
  if (p && p.parent && p.parent.type === "function_definition") return null;
  return p;
}
const dentro = (n, a) => n.startIndex >= a.startIndex && n.endIndex <= a.endIndex;
// -fstack-protector-strong (stack_protect_decl_phase de cfgexpand.cc): 1 = array de char, que va
// pegado al canario; 2 = otro array, o un struct con un array dentro; 0 = lo demás
function faseProtector(t) {
  const clasifica = t => {
    t = sinConst(t);
    if (t.k === "arr") { const e = sinConst(t.de); return e.k === "ent" && e.tam === 1 && e.esChar ? { char: true, arr: true } : { ...clasifica(e), arr: true }; }
    if (t.k === "struct") { const r = { agr: true }; for (const c of t.campos || []) { const x = clasifica(c.tipo); r.char ||= x.char; r.arr ||= x.arr; } return r; }
    return {};
  };
  const b = clasifica(t);
  if (b.char && !b.agr) return 1;
  return b.arr ? 2 : 0;
}

function ancestros(n, hasta) {
  const out = [];
  for (let p = n.parent; p && p.id !== hasta.id; p = p.parent) out.push(p);
  return out;
}

function descendientes(n, ...tipos) {
  const out = [];
  const visita = x => { if (tipos.includes(x.type)) out.push(x); for (const c of x.namedChildren) visita(c); };
  visita(n);
  return out;
}

function buscaError(n) {
  if (n.isMissing || n.type === "ERROR") return n;
  for (const c of n.children) { const e = buscaError(c); if (e) return e; }
  return null;
}
function anterior(n) {
  let p = n.previousSibling;
  while (p && p.isMissing) p = p.previousSibling;
  if (p) { while (p.lastChild) p = p.lastChild; return p; }
  return n.parent;
}
