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
  "assert.h": "assert", "stdckdint.h": "ckd_add ckd_sub ckd_mul", "setjmp.h": "setjmp longjmp", "signal.h": "signal raise",
};
for (const [h, fs] of Object.entries(DECLARADAS)) for (const f of fs.split(" ")) if (!BIBLIOTECA[f]) BIBLIOTECA[f] = h;
const HECHAS = new Set(("malloc calloc realloc free printf puts putchar abs labs exit sqrt pow fabs floor ceil round strlen strcpy strcat strncpy strcmp strncmp strchr strrchr " +
  "memcpy memmove memset sprintf snprintf isdigit isalpha isalnum isspace isupper islower ispunct isxdigit isprint iscntrl isgraph toupper tolower atoi atol").split(" "));

const TIPO_DEVUELTO = {
  labs: T.long, atol: T.long, strlen: TYPEDEFS.size_t, sqrt: T.double, pow: T.double, fabs: T.double, floor: T.double, ceil: T.double, round: T.double,
  strcpy: puntero(T.char), strcat: puntero(T.char), strncpy: puntero(T.char), strchr: puntero(T.char), strrchr: puntero(T.char),
  memcpy: puntero(T.void), memmove: puntero(T.void), memset: puntero(T.void),
  malloc: puntero(T.void), calloc: puntero(T.void), realloc: puntero(T.void), free: T.void,
};

const CABECERAS = {
  "stdio.h": ["NULL", "EOF"], "stdlib.h": ["NULL", "EXIT_SUCCESS", "EXIT_FAILURE"], "stddef.h": ["NULL"],
  "string.h": ["NULL"], "limits.h": [], "stdbool.h": [], "math.h": [], "stdint.h": [], "stdckdint.h": [],
};
const MACROS_DE = {
  NULL: "((void *)0)", EOF: "(-1)", EXIT_SUCCESS: "0", EXIT_FAILURE: "1",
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
const conConst = t => (t.constante ? t : Object.assign(Object.create(t), { nombre: "const " + t.nombre, constante: true, sinConst: t }));
const conNombre = (t, nombre) => Object.assign(Object.create(t), { nombre, base: t.nombre });
const esAgregado = t => ["arr", "struct"].includes(sinConst(t).k);
const sinConst = t => (t.constante ? t.sinConst : t);
const esCharDe1 = t => t.k === "ent" && t.tam === 1;
const verdad = x => (typeof x.v === "bigint" ? x.v !== 0n : x.v !== 0);

// ── el intérprete ─────────────────────────────────────────────────────────────────────────────────────
export function ejecuta(codigo, opciones = {}) {
  const traza = {
    codigo,
    compilacion: { orden: "gcc -Wall -Wextra -g -O0 programa.c -o programa", mensajes: "", ok: true },
  };
  const pre = preprocesa(codigo, {});
  for (const h of pre.incluidos) for (const m of [...(CABECERAS[h.nombre] || []), ...(MACROS_CABECERA[h.nombre] || [])])
    if (!pre.macros.has(m)) pre.macros.set(m, { cuerpo: MACROS_DE[m] });
  const texto = preprocesa(codigo, Object.fromEntries([...pre.macros].filter(([k, v]) => !v.linea).map(([k, v]) => [k, v.cuerpo]))).texto;
  const arbol = parser.parse(texto);
  let prog = null, alinea = 1;
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    prog = new Programa(arbol, texto, pre.incluidos.map(h => h.nombre), { ...opciones, alineaRodata: alinea });
    try {
      prog.analiza();
    } catch (e) {
      if (e instanceof ErrorCompila) {
        traza.compilacion.ok = false;
        traza.compilacion.mensajes = mensajeGcc(codigo, e);
        return traza;
      }
      if (e instanceof ErrorEnlace) {   // compila, pero el enlazador no encuentra la función
        traza.compilacion.ok = false;
        traza.compilacion.mensajes = `/usr/bin/ld: programa.o: in function \`${e.desde}':\nprograma.c:${e.linea}:(.text): undefined reference to \`${e.message}'\ncollect2: error: ld returned 1 exit status\n`;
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
  traza.compilacion.mensajes = prog.avisos.join("");
  Object.assign(traza, r);
  const avisos = prog.avisosLab();
  if (avisos.length) traza.avisos = avisos;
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
  }

  // ── antes de ejecutar: errores de compilación, funciones, literales ──
  analiza() {
    const raiz = this.arbol.rootNode;
    const malo = buscaError(raiz);
    if (malo) {
      const ant = malo.isMissing ? anterior(malo) : malo;
      const l = ant.endPosition.row + 1, c = ant.endPosition.column + 1;
      if (malo.isMissing) {
        const sig = siguienteHoja(raiz, malo.endIndex);
        throw new ErrorCompila(`expected '${malo.type}'` + (sig ? ` before '${sig.text}'` : ""), l, c, { nodo: malo, ancho: 1, arreglo: malo.type });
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
          else throw new NoSoportado("variables globales", linea(n));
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
    if (!this.funciones.has("main")) throw new ErrorCompila("undefined reference to `main'", 1, 1);
    // llamadas a funciones sin declarar antes: GCC 15 da un error
    for (const llamada of descendientes(raiz, "call_expression")) {
      const f = llamada.childForFieldName("function");
      if (f.type !== "identifier") continue;
      const nombre = f.text;
      if (this.esVariableVisible(llamada, nombre)) continue;
      const decl = this.declaradas.get(nombre);
      if (decl !== undefined && decl < llamada.startIndex) continue;
      if (BIBLIOTECA[nombre] && this.incluidos.has(BIBLIOTECA[nombre])) continue;
      throw new ErrorCompila(`implicit declaration of function '${nombre}' [-Wimplicit-function-declaration]`, linea(f), f.startPosition.column + 1,
        { nodo: f, ancho: nombre.length, cabecera: BIBLIOTECA[nombre], funcion: nombre });
    }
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
      if (f.type === "identifier" && !this.funciones.has(f.text) && !BIBLIOTECA[f.text] && !this.esVariableVisible(llamada, f.text))
        { let g = llamada; while (g && g.type !== "function_definition") g = g.parent;
          throw new ErrorEnlace(f.text, linea(f), g ? (descendientes(g.childForFieldName("declarator"), "identifier")[0] || {}).text : "main"); }
    }
    this.colocaLiterales();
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
    // va alineado a 8, y las constantes double, a 8 (16 las máscaras de signo)
    const largos = this.literalesEnOrden().some(l => this.bytesLiteral(l).length >= 31);
    this.alineaNecesaria = this.opciones.alineaRodata || 1;
    let dir = RODATA + 4;
    const alinea = Math.max(this.alineaNecesaria, largos ? 8 : 1);
    dir = Math.ceil(dir / alinea) * alinea;
    const pon = bytes => {
      const k = hex(bytes);
      if (this.literales.has(k)) return;
      if (bytes.length >= 31) dir = Math.ceil(dir / 8) * 8;
      this.rodata.b.set(bytes, dir - RODATA);
      this.literales.set(k, dir);
      dir += bytes.length;
    };
    for (const lit of this.literalesEnOrden()) {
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
  literalesEnOrden() {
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
    visita(this.arbol.rootNode);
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
        const t = this.typedefs.get(nodoTipo.text) || TYPEDEFS[nodoTipo.text];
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
        campos.push({ nombre: r.nombre, tipo: ft, desp });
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
      t = { k: "ent", nombre: nombre ? clave : "enum {...}", tam: 4, align: 4, sig: false, enum: true };
      if (nombre) this.structs.set(clave, t);
    }
    if (cuerpo) {
      let v = 0n;
      for (const e of cuerpo.namedChildren.filter(c => c.type === "enumerator")) {
        const val = e.childForFieldName("value");
        if (val) v = this.evalua(val).v;
        this.enumeradores.set(e.childForFieldName("name").text, v);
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
      case "array_declarator": {
        const tam = d.childForFieldName("size");
        let n = null;
        if (tam) n = Number(this.constante(tam));
        return this.declarador(d.childForFieldName("declarator"), { pendienteArray: true, de: base, n, nodo: d });
      }
      case "function_declarator": {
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
          params.push({ nombre: r.nombre, tipo: t, nodo: r.nodo });
        }
        const r = this.declarador(d.childForFieldName("declarator"), base);
        const f = funcion(base, params.map(p => p.tipo), variadica);
        f.params = params.map(p => p.tipo);
        return { nombre: r.nombre, tipo: { ...f, parametros: params }, nodo: r.nodo };
      }
      case "parenthesized_declarator": return this.declarador(d.namedChildren[0], base);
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
        if (d.children.some(x => x.type === "storage_class_specifier" && x.text === "static")) throw new NoSoportado("variables static", linea(d));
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
      v.redefinida = defs.length >= 2 || defs.some(d => ancestros(d, bloque).some(x => ["for_statement", "while_statement", "do_statement", "if_statement", "switch_statement", "conditional_expression"].includes(x.type)));
    }
    const rango = v => (!v.ssa ? 0 : v.redefinida ? 1 : 2);
    const orden = lista => [...lista].sort((a, b) => b.tipo.tam - a.tipo.tam || rango(b) - rango(a) ||
      (rango(a) === 2 ? b.primeraDef - a.primeraDef : b.indice - a.indice));
    const rbx = this.guardaRbx(cuerpo);
    let off = (rbx ? 16 : 0) + (protegida ? 8 : 0);
    const sube = (tam, al) => { off = Math.ceil((off + tam) / al) * al; return -off; };
    const fases = protegida
      ? [locales.filter(v => fase(v) === 1), locales.filter(v => fase(v) === 2), locales.filter(v => fase(v) === 0)]
      : [locales];
    // un array, struct o union de 16 bytes o más, alineado a 16 (ix86_local_alignment)
    for (const fs of fases) for (const v of orden(fs)) v.desp = sube(v.tipo.tam, esAgregado(v.tipo) && v.tipo.tam >= 16 ? 16 : v.tipo.align);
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
    f.colocacion = { params, locales, tamMarco: total, canario: protegida ? (rbx ? 24 : 8) : 0, enPila };
    return f.colocacion;
  }

  // Lo que el laboratorio hace distinto de gdb, aunque el programa salga igual
  avisosLab() {
    const out = [];
    for (const n of descendientes(this.arbol.rootNode, "if_statement", "while_statement", "do_statement", "for_statement")) {
      const c = n.type === "for_statement" ? n.childForFieldName("condition") : n.childForFieldName("condition");
      if (c && c.startPosition.row !== c.endPosition.row)
        out.push(`La condición de la línea ${linea(c)} ocupa varias líneas. gdb se para en ellas, una tras otra, mientras la comprueba; el laboratorio la comprueba de una vez.`);
    }
    return out;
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

  // GCC -O0 guarda rbx (push rbx) cuando un valor intermedio tiene que sobrevivir a una llamada:
  // a la izquierda de un operador hay algo calculado y a la derecha, una llamada
  guardaRbx(cuerpo) {
    // lo que no necesita un registro: un nombre, una constante, sizeof, &x, o eso mismo con un cast
    const trivial = n => ["identifier", "number_literal", "char_literal", "string_literal", "concatenated_string", "true", "false", "null", "sizeof_expression"].includes(n.type) ||
      (n.type === "parenthesized_expression" && trivial(n.namedChildren[0])) ||
      (n.type === "cast_expression" && trivial(n.childForFieldName("value"))) ||
      (n.type === "pointer_expression" && n.child(0).type === "&" && n.childForFieldName("argument").type === "identifier");
    const conLlamada = n => n.type === "call_expression" || descendientes(n, "call_expression").length > 0;
    for (const b of descendientes(cuerpo, "binary_expression")) {
      const op = b.childForFieldName("operator").type;
      if (op === "&&" || op === "||") continue;
      const iz = b.childForFieldName("left"), de = b.childForFieldName("right");
      if (!trivial(iz) && conLlamada(de)) return true;
    }
    // los argumentos se calculan de derecha a izquierda: si uno con una llamada tiene a su derecha
    // algo calculado, ese valor tiene que sobrevivir a la llamada
    for (const c of descendientes(cuerpo, "call_expression")) {
      const args = c.childForFieldName("arguments").namedChildren.filter(a => a.type !== "comment");
      for (let i = 0; i < args.length; i++)
        if (conLlamada(args[i]) && args.slice(i + 1).some(a => !trivial(a))) return true;
    }
    return false;
  }

  // ── la ejecución ──
  corre() {
    this.pila = this.mem.region(PILA_BASE, PILA_FIN - PILA_BASE, "pila");
    // la pila de antes de main tiene lo que dejó el arranque del programa: no se sabe
    this.pila.def.fill(0);
    this.bajo = PILA_FIN;             // lo más bajo de la pila que han escrito las funciones del programa
    const main = this.funciones.get("main");
    let codigo = 0;
    let senal = null, noSoportado = null;
    try {
      const r = this.llama(main, [], null);
      codigo = Number(BigInt.asIntN(8, r ? r.v : 0n) & 0xffn);
    } catch (e) {
      if (e instanceof Salida) codigo = e.codigo & 0xff;
      else if (e instanceof Senal) senal = e;
      else if (e instanceof Cortado) { /* el programa sigue: se para la traza */ }
      else if (e instanceof NoSoportado) { noSoportado = { que: e.message, linea: e.linea ?? null }; }
      else throw e;
    }
    this.flush();
    const salida = this.decoder.decode(Uint8Array.from(this.salida));
    const out = { ejecucion: { salida, codigo_salida: codigo }, pasos: this.pasos, cortado: this.pasos.length >= MAX_PASOS };
    if (noSoportado) { out.noSoportado = noSoportado; out.ejecucion.codigo_salida = null; }
    if (senal) {
      out.ejecucion.codigo_salida = null;
      out.ejecucion.senal = senal.senal;
      out.senal = { senal: senal.senal, linea: senal.extra?.sinLinea || !this.ultimaParada ? null : this.ultimaParada.linea };
    }
    return out;
  }

  flush() {}

  llama(f, args, desde) {
    const col = this.colocacion(f);
    const llamante = this.marcos[this.marcos.length - 1];
    const marco = llamante ? llamante.marco - llamante.f.colocacion.tamMarco - col.enPila - 16 : MARCO_MAIN;
    const m = { f, marco, ambitos: [new Map()], vars: [], linea: linea(f.nodo), nodo: null };
    if (llamante) {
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
      this.vuelve = { funcion: f.nombre, tipo: tret.nombre, valor: this.describeValor(tret, v) };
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
    if (!forzar && this.ultimaParada && this.ultimaParada.marco === m && this.ultimaParada.linea === l && !this.vuelve) return;
    m.linea = l;
    m.nodo = nodo;
    m.volvio = false;
    if (this.pasos.length >= MAX_PASOS) throw new Cortado();
    const paso = { linea: l, pila: [], monton: [], escribe: "", eventos: [] };
    for (let i = this.marcos.length - 1; i >= 0; i--) paso.pila.push(this.fotoMarco(this.marcos[i]));
    paso.monton = this.fotoMonton(paso.pila);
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
    return { funcion: m.f.nombre, linea: m.linea, variables: ordenadas.map(v => this.fotoVariable(v)), marco: m.marco };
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
    if (!this.mem.definido(dir, t.tam)) {
      // restos: en el programa de verdad, lo que hubiera antes en esa memoria. No se inventa: «??»
      d.sinValor = true;
      const def = this.mem.busca(dir, t.tam).def, base = this.mem.busca(dir, t.tam).base;
      d.bytes = Array.from(bytes, (b, i) => def[dir - base + i] ? b.toString(16).padStart(2, "0") : "??").join("");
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
    if (v) {
      const r = this.mem.regiones.find(r => Number(v) >= r.base && Number(v) < r.base + r.tam);
      if (r && r.soloLectura) d.zona = "solo lectura";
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
    for (let i = m.ambitos.length - 1; i >= 0; i--) if (m.ambitos[i].has(nombre)) return m.ambitos[i].get(nombre);
    return null;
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
          if (this.funciones.has(n.text)) throw new NoSoportado("punteros a función", linea(n));
          throw new NoSoportado("el nombre " + n.text, linea(n));
        }
        return this.lee(v.dir, v.tipo);
      }
      case "pointer_expression": {
        if (n.child(0).type === "&") {
          const iz = this.izquierdo(n.childForFieldName("argument"));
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

  lee(dir, t) {
    const tb = sinConst(t);
    if (tb.k === "arr") return valor(puntero(tb.de), BigInt(dir));
    if (tb.k === "fun") throw new NoSoportado("punteros a función");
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
      case "identifier": { const v = this.busca(n.text, n); if (!v) throw new NoSoportado("el nombre " + n.text, linea(n)); return v.tipo; }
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
        return TIPO_DEVUELTO[n.childForFieldName("function").text] || T.int;
      }
      default: throw new NoSoportado("el tipo de " + n.type, linea(n));
    }
  }

  tipoNombre(n) {   // type_descriptor
    const base = this.tipoBase(n.childForFieldName("type"), n);
    const d = n.childForFieldName("declarator");
    if (!d) return base;
    if (d.type === "abstract_pointer_declarator") {
      let t = puntero(base);
      let x = d;
      while (x.namedChildren.some(c => c.type === "abstract_pointer_declarator")) { t = puntero(t); x = x.namedChildren.find(c => c.type === "abstract_pointer_declarator"); }
      return t;
    }
    throw new NoSoportado("el tipo " + n.text, linea(n));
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
    if (fn.type !== "identifier") throw new NoSoportado("llamar a " + fn.type, linea(n));
    const nombre = fn.text;
    const nodosArg = n.childForFieldName("arguments").namedChildren.filter(c => c.type !== "comment");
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
    if (!this.heap) this.heap = new Monton(this.mem, NoSoportado, msg => { this.escribe(utf8.encode(msg + "\n")); throw new Senal("SIGABRT", { sinLinea: true }); });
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
  fotoMonton(pila) {
    if (!this.bloques.size) return [];
    const tipos = new Map();
    const busca = v => {
      if (v.clase === "puntero" && this.bloques.has(v.valor) && v.tam_destino && !tipos.has(v.valor)) tipos.set(v.valor, v.tipoDestino);
      for (const p of [...(v.elementos || []), ...(v.campos || [])]) busca(p);
    };
    pila.forEach(m => m.variables.forEach(busca));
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
function mensajeGcc(codigo, e) {
  const lineas = codigo.split("\n");
  const num = n => String(n).padStart(5) + " | ";
  let f = e.nodo;
  while (f && f.type !== "function_definition") f = f.parent;
  const nombreF = f ? (descendientes(f.childForFieldName("declarator"), "identifier")[0] || {}).text : null;
  let m = nombreF ? `programa.c: In function '${nombreF}':\n` : "";
  m += `programa.c:${e.linea}:${e.col}: error: ${e.message}\n`;
  if (e.nodo) {
    m += num(e.linea) + (lineas[e.linea - 1] || "") + "\n";
    m += "      | " + " ".repeat(e.col - 1) + "^" + "~".repeat(Math.max(0, (e.ancho || 1) - 1)) + "\n";
    if (e.arreglo) m += "      | " + " ".repeat(e.col - 1) + e.arreglo + "\n";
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
