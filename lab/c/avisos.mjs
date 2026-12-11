// avisos.mjs · los avisos de GCC 15 (gcc -Wall -Wextra -g -O0) que da el laboratorio, letra a letra.
//
// Cada aviso se busca en el árbol del programa, sin ejecutarlo, y se escribe como lo escribe GCC: la
// línea «programa.c:L:C: warning: … [-Wnombre]», la línea del programa con su número, y debajo las
// marcas (^ donde apunta, ~ lo que abarca), las etiquetas de tipos y la corrección que propone.
// Comprobado contra GCC 15.2 con los programas del libro y con los de lab/avisos/ (herramientas/avisos.py).
//
// GCC no los da en el orden del programa, sino en el de sus etapas, y aquí se repite:
//   1. al leer el programa (de arriba abajo): tipos, formatos, paréntesis, variables sin usar…
//   2. por cada función, al pasarla a GIMPLE: «may fall through» y «control reaches end»
//   3. las funciones y variables static sin usar («At top level»), de abajo arriba
//   4. por cada función, las comprobaciones sobre SSA: snprintf que se corta, variables sin valor,
//      punteros usados después de free
//   5. por cada función, al generar el código: strcpy que se sale, free de algo que no es del montón
//
// Lo que no sabe ver no lo dice (el laboratorio avisa de que no da todos los avisos de GCC).

import { T, TYPEDEFS, promueve, comun, esEntero } from "./tipos.mjs";
import { DECLARADOS, VARIABLES } from "./glibc.mjs";

// ── el nombre de un tipo como lo escribe GCC ─────────────────────────────────────────────────────────
const NOMBRES = { long: "long int", "unsigned long": "long unsigned int", "long long": "long long int",
  "unsigned long long": "long long unsigned int", short: "short int", "unsigned short": "short unsigned int", _Bool: "bool" };
const esAlias = t => !!t && typeof t.base === "string" && t.base !== t.nombre;
export function nombreGcc(t) {
  if (!t) return "?";
  if (t.constante && t.sinConst) {
    const b = t.sinConst;
    return b.k === "ptr" ? nombreGcc(b) + " const" : "const " + nombreGcc(b);
  }
  if (esAlias(t)) return t.nombre;
  switch (t.k) {
    case "ptr": {
      const a = t.a;
      if (a.k === "arr") return nombreGcc(a.de) + " (*)[" + a.n + "]";
      if (a.k === "fun") return nombreGcc(a.ret) + " (*)(" + (a.params.length ? a.params.map(nombreGcc).join(", ") : "void") + ")";
      const n = nombreGcc(a);
      return t.constA ? "const " + n + " *" : a.k === "ptr" && !a.constante ? n + "*" : n + " *";
    }
    case "arr": return nombreGcc(t.de) + "[" + t.n + "]";
    case "struct": return t.nombre;
    default: return NOMBRES[t.nombre] || t.nombre;
  }
}
// entre comillas, con el tipo de verdad si es un typedef: 'size_t' {aka 'long unsigned int'}
const conAka = t => esAlias(t) && base(t).k !== "struct";
const citado = t => conAka(t) ? `'${t.nombre}' {aka '${nombreGcc(base(t))}'}` : `'${nombreGcc(t)}'`;
const etiqueta = t => conAka(t) ? `${t.nombre} {aka ${nombreGcc(base(t))}}` : nombreGcc(t);
function base(t) {
  if (!esAlias(t)) return t;
  const p = Object.getPrototypeOf(t);
  return p && p !== Object.prototype ? base(p) : T[t.base] || t;
}
const sinConst = t => (t && t.constante ? t.sinConst : t);
const sinSigno = t => { const b = base(sinConst(t)); return b && b.k === "ent" && b.sig === false; };
const conSigno = t => { const b = base(sinConst(t)); return b && b.k === "ent" && b.sig !== false; };

// ── el árbol ──────────────────────────────────────────────────────────────────────────────────────
const sinParentesis = n => { while (n && n.type === "parenthesized_expression") n = n.namedChildren[0]; return n; };
const padre = n => { let p = n.parent; while (p && p.type === "parenthesized_expression") p = p.parent; return p; };
// lo que GCC se salta al recuperarse de un error de sintaxis no cuenta para nada
let SALTADOS = [];
const saltado = x => SALTADOS.some(([a, b]) => x.startIndex >= a && x.endIndex <= b);
function descendientes(n, ...tipos) {
  const out = [];
  const visita = x => { if (saltado(x)) return; if (tipos.includes(x.type)) out.push(x); for (const c of x.namedChildren) visita(c); };
  visita(n);
  return out;
}
const dentro = (n, a) => n.startIndex >= a.startIndex && n.endIndex <= a.endIndex;
const op = n => n.childForFieldName("operator");
const COMPARA = ["<", ">", "<=", ">="], IGUAL = ["==", "!="];
const esLiteralEntero = n => { n = sinParentesis(n); return n && (n.type === "number_literal" && !/[.eEpP]/.test(n.text.replace(/^0[xX][0-9a-fA-F]*$/, "0")) || n.type === "char_literal"); };
function valorEntero(n) {
  n = sinParentesis(n);
  if (!n) return null;
  if (n.type === "number_literal") {
    const t = n.text.replace(/[uUlL]+$/, "");
    if (/[.eEpP]/.test(t) && !/^0[xX]/.test(t)) return null;
    try { return /^0[0-7]+$/.test(t) ? BigInt("0o" + t.slice(1)) : BigInt(t); } catch { return null; }
  }
  if (n.type === "char_literal") { const c = n.text.slice(1, -1); return c.length === 1 ? BigInt(c.charCodeAt(0)) : null; }
  if (n.type === "unary_expression" && n.child(0).type === "-") { const v = valorEntero(n.childForFieldName("argument")); return v === null ? null : -v; }
  if (n.type === "binary_expression") {
    const a = valorEntero(n.childForFieldName("left")), b = valorEntero(n.childForFieldName("right"));
    if (a === null || b === null) return null;
    switch (op(n).type) { case "+": return a + b; case "-": return a - b; case "*": return a * b;
      case "/": return b ? a / b : null; case "%": return b ? a % b : null; case "==": return a === b ? 1n : 0n; case "!=": return a !== b ? 1n : 0n;
      case "<": return a < b ? 1n : 0n; case ">": return a > b ? 1n : 0n; case "<=": return a <= b ? 1n : 0n; case ">=": return a >= b ? 1n : 0n; }
  }
  return null;
}
const esConstante = n => valorEntero(n) !== null;

// ── dónde: líneas y columnas como las cuenta GCC (columnas «de pantalla», el tabulador hasta 8) ──
class Fuente {
  constructor(codigo, texto) {
    this.original = codigo.split("\n");
    this.expandido = texto.split("\n");
  }
  // la columna en el programa escrito de una posición del texto ya preprocesado (las macros cambian el largo)
  columna(fila, col) {
    const o = this.original[fila] ?? "", e = this.expandido[fila] ?? "";
    if (o === e) return this.pantalla(o, col);
    let i = 0;
    while (i < o.length && i < e.length && o[i] === e[i]) i++;
    if (col < i) return this.pantalla(o, col);
    let j = 0;
    while (j < o.length - i && j < e.length - i && o[o.length - 1 - j] === e[e.length - 1 - j]) j++;
    if (col >= e.length - j) return this.pantalla(o, o.length - (e.length - col));
    return null;   // dentro de una macro: el laboratorio no lo sabe colocar
  }
  pantalla(l, col) {
    let c = 0;
    for (let k = 0; k < col && k < l.length; k++) c = l[k] === "\t" ? c + 8 - (c % 8) : c + 1;
    return c + 1;
  }
  linea(n) { return (this.original[n - 1] ?? "").replace(/\t/g, (m, k, s) => " ".repeat(8 - (this.pantalla(s, k) - 1) % 8)); }
}

// una posición del árbol → { l, c }; el final de un nodo (su último carácter) → { l, c }
let F = null;
const pos = (n) => { const c = F.columna(n.startPosition.row, n.startPosition.column); return c === null ? null : { l: n.startPosition.row + 1, c }; };
const fin = (n) => {
  let row = n.endPosition.row, col = n.endPosition.column - 1;
  if (col < 0) return null;
  const c = F.columna(row, col);
  return c === null ? null : { l: row + 1, c };
};

// Un lugar: el ^ en (l, c) y, si hay, un tramo ~ en la misma línea
function lugar(caret, desde, hasta) {
  const a = pos(caret);
  if (!a) return null;
  const r = { l: a.l, c: a.c };
  if (desde) {
    const x = pos(desde), y = fin(hasta || desde);
    if (!x || !y || x.l !== a.l) return r;
    r.tramos = [[x.c, y.l === a.l ? y.c : x.c]];
  }
  return r;
}
const enNodo = n => lugar(n, n, n);                                         // ^ al principio y ~ hasta el final
const enOperador = n => { const o = op(n); return lugar(o, o, o); };        // ^ y ~ del operador
const enExpresion = n => lugar(op(n), n.childForFieldName("left") || n.childForFieldName("argument") || n, n);   // ~~^~~

// ── escribir ──────────────────────────────────────────────────────────────────────────────────────
// un diagnóstico: { nivel, lugar {l, c, tramos, otros: [{l, tramos}]}, msg, flag, funcion, etiquetas, arreglo, sinFuente }
export function escribe(diags, codigo, texto) {
  F = new Fuente(codigo, texto ?? codigo);
  let out = "", contexto, ultimo = null;
  for (const d of diags) {
    if (d.funcion !== undefined && d.funcion !== contexto) {
      if (d.funcion) out += `programa.c: In function '${d.funcion}':\n`;
      else if (contexto) out += "programa.c: At top level:\n";
      contexto = d.funcion;
    }
    const L = d.lugar;
    out += `programa.c:${L.l}:${L.c}: ${d.nivel}: ${d.msg}${d.flag ? ` [${d.flag}]` : ""}\n`;
    const clave = `${L.l}:${L.c}:${JSON.stringify(L.tramos || [])}`;
    if (d.cuerpo) out += d.cuerpo;
    else if (!d.sinFuente && clave !== ultimo) out += dibuja(d);
    ultimo = clave;
    if (d.extra) out += d.extra;
  }
  return out;
}
const margen = n => String(n).padStart(5) + " | ";
const vacio = "      | ";
function dibuja(d) {
  const L = d.lugar;
  let out = margen(L.l) + F.linea(L.l) + "\n";
  const marcas = [];
  for (const [a, b] of L.tramos || []) for (let c = a; c <= b; c++) marcas[c] = "~";
  for (const e of d.etiquetas || []) if (e.tramo) for (let c = e.tramo[0]; c <= e.tramo[1]; c++) marcas[c] ||= "~";
  marcas[L.c] = "^";
  let ancho = marcas.length;
  for (const o of L.otros || []) for (const [, b] of o.tramos) ancho = Math.max(ancho, b + 1);
  out += vacio + linea(marcas) + "\n";
  // las etiquetas (los tipos de un formato): una barra bajo cada una y su texto; si no caben en una
  // fila, la de la derecha va arriba y las demás debajo, con sus barras
  const et = (d.etiquetas || []).slice().sort((a, b) => a.col - b.col);
  if (et.length) {
    out += vacio + linea(barras(et)) + "\n";
    const filas = [];
    for (let i = et.length - 1; i >= 0; i--) {
      const e = et[i], f = filas[filas.length - 1];
      if (f && e.col + e.texto.length < f[0].col) f.unshift(e);
      else filas.push([e]);
    }
    filas.forEach((fila, k) => {
      const m = barras(et.filter(e => filas.slice(k + 1).some(g => g.includes(e))));
      for (const e of fila) for (let c = 0; c < e.texto.length; c++) m[e.col + c] = e.texto[c];
      out += vacio + linea(m) + "\n";
    });
  }
  if (d.arreglo) { const m = []; for (const a of [].concat(d.arreglo)) for (let c = 0; c < a.texto.length; c++) m[a.col + c] = a.texto[c]; out += vacio + linea(m) + "\n"; }
  for (const o of L.otros || []) {
    out += margen(o.l) + F.linea(o.l) + "\n";
    const m = [];
    for (const [a, b] of o.tramos) for (let c = a; c <= b; c++) m[c] = "~";
    out += vacio + linea(m, ancho) + "\n";
  }
  return out;
}
const barras = et => { const m = []; for (const e of et) m[e.col] = "|"; return m; };
function linea(m, ancho = 0) {
  let s = "";
  for (let c = 1; c < Math.max(m.length, ancho); c++) s += m[c] || " ";
  return ancho ? s : s.replace(/\s+$/, "");
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════
// Los avisos. P es el Programa del intérprete (ya analizado): sus tipos, sus funciones y sus variables.
// ═════════════════════════════════════════════════════════════════════════════════════════════════
export function avisos(P, arbol, codigo, texto, errores = []) {
  F = new Fuente(codigo, texto);
  SALTADOS = P.saltados || [];
  const raiz = arbol.rootNode;
  const lectura = [];             // etapa 1: { orden, sub, d }
  const porFuncion = new Map();   // etapas 2, 4 y 5
  const arriba = [];              // etapa 3
  const funciones = raiz.namedChildren.filter(n => n.type === "function_definition");
  const nombreDe = f => { let d = f.childForFieldName("declarator"); while (d && d.type !== "function_declarator") d = d.childForFieldName("declarator"); d = d && d.childForFieldName("declarator"); while (d && d.type !== "identifier") d = d.childForFieldName("declarator") || d.namedChildren[0]; return d ? d.text : null; };
  const funcionDe = n => { let f = n; while (f && f.type !== "function_definition") f = f.parent; return f; };
  const tipo = n => P.tipoSinEjecutar(n);
  let sub = 0;
  const avisa = (orden, d, nodo) => {
    if (!d.lugar) return;
    const f = nodo ? funcionDe(nodo) : null;
    d.funcion = f ? nombreDe(f) : null;
    d.nivel ||= "warning";
    lectura.push({ orden, sub: sub++, d });
  };
  const nota = (l, msg, extra = {}) => l ? ({ nivel: "note", lugar: l, msg, ...extra }) : null;
  const etapa = (f, k, d) => {
    if (!d.lugar) return;
    d.funcion = nombreDe(f); d.nivel ||= "warning";
    if (!porFuncion.has(f.id)) porFuncion.set(f.id, [[], [], [], [], [], []]);
    porFuncion.get(f.id)[k].push(d);
  };
  const conNotas = (d, ...notas) => { d.notas = notas.filter(Boolean); return d; };

  // los errores de funciones sin declarar (GCC sigue leyendo y los da todos, con sus avisos)
  let notaNoDeclarada = false;
  const erroneos = new Set(errores.filter(e => e.tipo === "puntero").map(e => e.campo.id));
  for (const e of errores) {
    if (e.tipo === "nodeclarada") {
      const quiza = parecido(e.nombre, candidatos(e.nodo, false));
      avisa(e.orden, { nivel: "error", lugar: enNodo(e.nodo), msg: `'${e.nombre}' undeclared (first use in this function)` + (quiza ? `; did you mean '${quiza}'?` : ""),
        arreglo: quiza ? [{ col: pos(e.nodo).c, texto: quiza }] : null,
        notas: notaNoDeclarada ? [] : [nota(enNodo(e.nodo), "each undeclared identifier is reported only once for each function it appears in")] }, e.nodo);
      notaNoDeclarada = true;
      continue;
    }
    if (e.tipo === "esperado") {   // el ';' que falta: el cuerpo (línea, ^, ';' y la línea siguiente) ya viene escrito
      avisa(e.orden, { nivel: "error", lugar: { l: e.linea, c: e.col }, msg: e.msg, cuerpo: e.cuerpo }, e.nodo);
      continue;
    }
    if (e.tipo === "puntero") {
      avisa(e.orden, { nivel: "error", lugar: lugar(e.nodo), msg: `'${e.nombre}' is a pointer; did you mean to use '->'?`, arreglo: [{ col: pos(e.nodo).c, texto: "->" }] }, e.nodo);
      continue;
    }
    if (e.tipo !== "implicita") continue;
    const l = enNodo(e.nodo);
    if (!e.cabecera) {
      const quiza = parecido(e.nombre, candidatos(e.nodo, true));
      avisa(e.orden, { nivel: "error", lugar: l, msg: `implicit declaration of function '${e.nombre}'` + (quiza ? `; did you mean '${quiza}'?` : ""), flag: "-Wimplicit-function-declaration",
        arreglo: quiza ? [{ col: l.c, texto: quiza }] : null }, e.nodo);
      continue;
    }
    const incluye = `include '<${e.cabecera}>' or provide a declaration of '${e.nombre}'`;
    const n1 = !e.cabecera ? null : e.primera
      ? { nivel: "note", lugar: { l: 1, c: 1 }, msg: incluye, sinFuente: true, extra: `  +++ |+#include <${e.cabecera}>\n` + margen(1) + F.linea(1) + "\n" }
      : nota(l, incluye);
    avisa(e.orden, { nivel: "error", lugar: l, msg: `implicit declaration of function '${e.nombre}'`, flag: "-Wimplicit-function-declaration", notas: [n1] }, e.nodo);
    if (INCOMPATIBLES.has(e.nombre))
      avisa(e.orden, { lugar: l, msg: `incompatible implicit declaration of built-in function '${e.nombre}'`, flag: "-Wbuiltin-declaration-mismatch", notas: [nota(l, incluye)] }, e.nodo);
  }

  // ── 1. al leer el programa ──
  for (const b of descendientes(raiz, "binary_expression")) {
    const o = op(b).type, iz = b.childForFieldName("left"), de = b.childForFieldName("right");
    const I = sinParentesis(iz), D = sinParentesis(de);
    const esI = iz.type !== "parenthesized_expression", esD = de.type !== "parenthesized_expression";
    // paréntesis que faltan (-Wparentheses)
    const enLado = (x, outer) => (esConstante(x) ? enOperador(outer) : enExpresion(x));
    if (o === "||") for (const [x, sinP] of [[I, esI], [D, esD]])
      if (sinP && x.type === "binary_expression" && op(x).type === "&&")
        avisa(x.endIndex, { lugar: enLado(x, b), msg: "suggest parentheses around '&&' within '||'", flag: "-Wparentheses" }, b);
    if (["<<", ">>"].includes(o)) for (const [x, sinP] of [[I, esI], [D, esD]])
      if (sinP && x.type === "binary_expression" && ["+", "-"].includes(op(x).type))
        avisa(b.endIndex, { lugar: enLado(x, b), msg: `suggest parentheses around '${op(x).type}' inside '${o}'`, flag: "-Wparentheses" }, b);
    if (["&", "|", "^"].includes(o)) for (const [x, sinP] of [[I, esI], [D, esD]])
      if (sinP && x.type === "binary_expression" && [...COMPARA, ...IGUAL].includes(op(x).type))
        avisa(b.endIndex, { lugar: enLado(x, b), msg: `suggest parentheses around comparison in operand of '${o}'`, flag: "-Wparentheses" }, b);
    if ([...COMPARA, ...IGUAL].includes(o)) {
      // !x == 5, a < b < 3: un valor que solo puede ser 0 o 1 comparado con algo
      const bool = esI && (I.type === "unary_expression" && I.child(0).type === "!" || I.type === "binary_expression" && COMPARA.includes(op(I).type));
      const k = valorEntero(D);
      if (bool && k !== null) {
        const r = [0n, 1n].map(v => ({ "==": v === k, "!=": v !== k, "<": v < k, ">": v > k, "<=": v <= k, ">=": v >= k })[o]);
        if (r[0] === r[1])
          avisa(b.endIndex, { lugar: enOperador(b), msg: `comparison of constant '${k}' with boolean expression is always ${r[0]}`, flag: "-Wbool-compare" }, b);
      }
      if (esI && I.type === "unary_expression" && I.child(0).type === "!" && IGUAL.includes(o) && !(k === 0n || k === 1n)) {
        const x = I.childForFieldName("argument"), p = pos(I), q = fin(I);
        avisa(b.endIndex, { lugar: enOperador(b), msg: "logical not is only applied to the left hand side of comparison", flag: "-Wlogical-not-parentheses",
          notas: [nota(lugar(I, I, I), "add parentheses around left hand side expression to silence this warning",
            { arreglo: p && q ? [{ col: p.c, texto: "(" }, { col: q.c + 1, texto: ")" }] : null, arregloJunto: true })] }, b);
        void x;
      }
      if (COMPARA.includes(o) && esI && I.type === "binary_expression" && COMPARA.includes(op(I).type))
        avisa(b.endIndex, { lugar: enExpresion(I), msg: "comparisons like 'X<=Y<=Z' do not have their mathematical meaning", flag: "-Wparentheses" }, b);
      // signos distintos (-Wsign-compare) y comparaciones que siempre dan lo mismo (-Wtype-limits)
      const ti = tipo(iz), td = tipo(de);
      if (ti && td && esEntero(base(sinConst(ti))) && esEntero(base(sinConst(td)))) {
        const c = comun(base(sinConst(ti)), base(sinConst(td)));
        const cerosD = valorEntero(D) === 0n, cerosI = valorEntero(I) === 0n;
        if (c.sig === false && ((cerosD && (o === "<" || o === ">=")) || (cerosI && (o === ">" || o === "<="))))
          avisa(b.endIndex, { lugar: enOperador(b), msg: `comparison of unsigned expression in '${cerosD ? o : (o === ">" ? "<" : ">=")} 0' is always ${o === "<" || o === ">" ? "false" : "true"}`, flag: "-Wtype-limits" }, b);
        else if (c.sig === false) {
          const pi = promueve(base(sinConst(ti))), pd = promueve(base(sinConst(td)));
          const s = pi.sig !== false ? [iz, pi] : pd.sig !== false ? [de, pd] : null;
          const u = s && (s[0] === iz ? de : iz);
          const vs = s && valorEntero(s[0]), vu = u && (sinParentesis(u).type === "sizeof_expression" ? 1n : valorEntero(u));
          if (s && !(vs !== null && vs >= 0n) && !(IGUAL.includes(o) && vu !== null && vu >= 0n && vu < 2n ** BigInt(8 * c.tam - 1)))
            avisa(b.endIndex, { lugar: lugar(op(b)), msg: `comparison of integer expressions of different signedness: ${citado(ti)} and ${citado(td)}`, flag: "-Wsign-compare" }, b);
        }
      }
      // comparar con un texto: compara direcciones (-Waddress)
      if (IGUAL.includes(o) && [I, D].some(x => x.type === "string_literal" || x.type === "concatenated_string"))
        avisa(b.endIndex, { lugar: enOperador(b), msg: "comparison with string literal results in unspecified behavior", flag: "-Waddress" }, b);
    }
    // desplazamientos de más (-Wshift-count-overflow) y divisiones entre cero (-Wdiv-by-zero)
    if (o === "<<" || o === ">>") {
      const k = valorEntero(D), t = tipo(iz);
      if (k !== null && t && esEntero(base(sinConst(t)))) {
        const ancho = BigInt(8 * promueve(base(sinConst(t))).tam);
        const lado = o === "<<" ? "left" : "right";
        if (k >= ancho) avisa(b.endIndex, { lugar: enOperador(b), msg: `${lado} shift count >= width of type`, flag: "-Wshift-count-overflow" }, b);
        else if (k < 0n) avisa(b.endIndex, { lugar: enOperador(b), msg: `${lado} shift count is negative`, flag: "-Wshift-count-negative" }, b);
      }
    }
    if ((o === "/" || o === "%") && valorEntero(D) === 0n) {
      const t = tipo(iz);
      if (t && esEntero(base(sinConst(t)))) avisa(b.endIndex, { lugar: lugar(op(b)), msg: "division by zero", flag: "-Wdiv-by-zero" }, b);
    }
    // sizeof(p) / sizeof(p[0]) con p un puntero: no da el número de elementos
    if (o === "/" && I.type === "sizeof_expression" && D.type === "sizeof_expression") {
      const a = sinParentesis(I.childForFieldName("value") || I.namedChildren[0]), bb = sinParentesis(D.childForFieldName("value") || D.namedChildren[0]);
      if (a && bb && a.type === "identifier") {
        const ta = tipo(a), v = P.buscaSinEjecutar(a.text, a);
        const elem = bb.type === "subscript_expression" && sinParentesis(bb.childForFieldName("argument")).text === a.text
          || bb.type === "pointer_expression" && bb.child(0).type === "*" && sinParentesis(bb.childForFieldName("argument")).text === a.text;
        if (ta && sinConst(ta).k === "ptr" && elem && v && !v.eraArray) {
          const te = tipo(bb);
          avisa(b.endIndex, { lugar: lugar(op(b)), msg: `division 'sizeof (${nombreGcc(ta)}) / sizeof (${nombreGcc(te)})' does not compute the number of array elements`, flag: "-Wsizeof-pointer-div",
            notas: [nota(enNodo(v.nodoNombre), "first 'sizeof' operand was declared here")] }, b);
        }
      }
    }
  }
  // sizeof de un parámetro declarado como array: da el tamaño de un puntero
  for (const s of descendientes(raiz, "sizeof_expression")) {
    const x = s.childForFieldName("value") || s.namedChildren[0];
    const a = sinParentesis(x);
    if (!a || a.type !== "identifier") continue;
    const v = P.buscaSinEjecutar(a.text, a);
    if (v && v.param && v.eraArray)
      avisa(s.endIndex - 0.5, { lugar: lugar(x.type === "parenthesized_expression" ? x : a), msg: `'sizeof' on array function parameter '${a.text}' will return size of ${citado(v.tipo)}`, flag: "-Wsizeof-array-argument",
        notas: [nota(lugar(v.nodoNombre, v.declaracion, v.declaracion), "declared here")] }, s);
  }
  // condiciones: asignaciones (=) usadas como verdad, << como verdad
  for (const n of descendientes(raiz, "if_statement", "while_statement", "do_statement", "for_statement", "conditional_expression")) {
    const c = n.childForFieldName("condition");
    if (!c) continue;
    let x = c.type === "parenthesized_expression" && n.type !== "for_statement" && n.type !== "conditional_expression" ? c.namedChildren[0] : c;
    if (x.type === "assignment_expression" && op(x).type === "=")
      avisa(c.endIndex, { lugar: x.childForFieldName("left").type === "identifier" ? enNodo(x.childForFieldName("left")) : lugar(x), msg: "suggest parentheses around assignment used as truth value", flag: "-Wparentheses" }, n);
    if (x.type === "binary_expression" && op(x).type === "<<")
      avisa(c.endIndex + 0.25, { lugar: enExpresion(x), msg: "'<<' in boolean context, did you mean '<'?", flag: "-Wint-in-bool-context" }, n);
  }
  // if (x); y else ; (-Wempty-body)
  for (const n of descendientes(raiz, "if_statement")) {
    const cons = n.childForFieldName("consequence");
    if (cons && cons.type === "expression_statement" && !cons.namedChildren.length && cons.startPosition.row === n.childForFieldName("condition").endPosition.row && !n.childForFieldName("alternative"))
      avisa(cons.endIndex, { lugar: lugar(cons), msg: "suggest braces around empty body in an 'if' statement", flag: "-Wempty-body" }, n);
  }
  // expresiones que no hacen nada: x; 5; x + 1; x == 5;
  for (const s of descendientes(raiz, "expression_statement")) {
    const e = s.namedChildren[0];
    if (!e) continue;
    const x = sinParentesis(e);
    const sinEfecto = y => { y = sinParentesis(y); return ["identifier", "number_literal", "char_literal", "string_literal"].includes(y.type) ||
      y.type === "binary_expression" && !["&&", "||"].includes(op(y).type) && sinEfecto(y.childForFieldName("left")) && sinEfecto(y.childForFieldName("right")) ||
      y.type === "unary_expression" && ["-", "+", "!", "~"].includes(y.child(0).type) && sinEfecto(y.childForFieldName("argument")) || y.type === "field_expression" && sinEfecto(y.childForFieldName("argument")); };
    if (sinEfecto(x) && x.type !== "string_literal")
      avisa(s.endIndex, { lugar: x.type === "binary_expression" ? enExpresion(x) : lugar(x), msg: "statement with no effect", flag: "-Wunused-value" }, s);
  }
  // devolver la dirección de una variable local
  for (const r of descendientes(raiz, "return_statement")) {
    const e = r.namedChildren[0];
    if (!e) continue;
    const x = sinParentesis(e);
    let v = null, en = null;
    if (x.type === "pointer_expression" && x.child(0).type === "&" && sinParentesis(x.childForFieldName("argument")).type === "identifier") { v = P.buscaSinEjecutar(sinParentesis(x.childForFieldName("argument")).text, x); en = enNodo(x); }
    else if (x.type === "identifier") { v = P.buscaSinEjecutar(x.text, x); if (!(v && sinConst(v.tipo).k === "arr")) v = null; en = enNodo(x); }
    if (v && !v.param && !v.static && !v.global)
      avisa(r.endIndex, { lugar: en, msg: "function returns address of local variable", flag: "-Wreturn-local-addr" }, r);
  }
  // un valor que no cabe al darlo a un char o un short (-Woverflow)
  const cabe = (k, t) => { const n = BigInt(8 * t.tam); return t.sig === false ? (k >= 0n && k < 2n ** n) : (k >= -(2n ** (n - 1n)) && k < 2n ** (n - 1n)); };
  const ajusta = (k, t) => { const n = 8n * BigInt(t.tam); let v = ((k % 2n ** n) + 2n ** n) % 2n ** n; if (t.sig !== false && v >= 2n ** (n - 1n)) v -= 2n ** n; return v; };
  const revisaValor = (valor, t, nodo) => {
    t = base(sinConst(t));
    const k = valorEntero(valor);
    if (k === null || !t || t.k !== "ent" || t.tam > 2 || esLiteralEntero(valor) && /[uUlL]/.test(sinParentesis(valor).text)) return;
    if (!esLiteralEntero(valor) && !(sinParentesis(valor).type === "unary_expression" && esLiteralEntero(sinParentesis(valor).childForFieldName("argument")))) return;
    if (k > 2147483647n || k < -2147483648n || cabe(k, t)) return;
    if (t.sig === false && k < 0n) return;   // -1 en un unsigned: GCC no avisa con -Wall
    const v = sinParentesis(valor);
    avisa(valor.endIndex, { lugar: v.type === "unary_expression" || v.text.startsWith("-") ? lugar(v) : enNodo(v),
      msg: `${t.sig === false ? "unsigned conversion" : "overflow in conversion"} from 'int' to '${nombreGcc(t)}' changes value from '${k}' to '${ajusta(k, t)}'`, flag: "-Woverflow" }, nodo);
  };
  for (const d of descendientes(raiz, "init_declarator")) {
    const v = d.childForFieldName("value");
    let nombre = d.childForFieldName("declarator");
    if (!v || nombre.type !== "identifier") continue;
    const w = P.buscaSinEjecutar(nombre.text, d.childForFieldName("value"));
    if (w && w.nodoNombre && w.nodoNombre.id === nombre.id) revisaValor(v, w.tipo, d);
  }
  // abs() con un real
  for (const c of descendientes(raiz, "call_expression")) {
    const f = c.childForFieldName("function");
    if (f.type !== "identifier" || !["abs", "labs"].includes(f.text) || P.funciones.has(f.text)) continue;
    const a = c.childForFieldName("arguments").namedChildren[0], t = a && tipo(a);
    if (t && base(sinConst(t)).k === "real")
      avisa(c.endIndex, { lugar: enNodo(f), msg: `using integer absolute value function '${f.text}' when argument is of floating-point type ${citado(promueve(base(t)) === base(t) && base(t).nombre === "float" ? T.float : base(t))}`, flag: "-Wabsolute-value" }, c);
  }
  // índices de tipo char (-Wchar-subscripts)
  for (const s of descendientes(raiz, "subscript_expression")) {
    const i = s.childForFieldName("index"), t = i && tipo(i);
    if (t && base(sinConst(t)) === T.char && !esLiteralEntero(i)) {
      const abre = s.children.find(c => c.type === "[");
      avisa(s.endIndex, { lugar: lugar(abre), msg: "array subscript has type 'char'", flag: "-Wchar-subscripts" }, s);
    }
  }
  // structs con menos valores que campos (-Wmissing-field-initializers)
  for (const d of descendientes(raiz, "declaration")) {
    const tn = d.childForFieldName("type");
    for (const c of d.childrenForFieldName("declarator")) {
      if (c.type !== "init_declarator") continue;
      const v = c.childForFieldName("value");
      if (!v || v.type !== "initializer_list") continue;
      const x = v.namedChildren;
      if (!x.length || x.some(y => y.type === "initializer_pair") || (x.length === 1 && valorEntero(x[0]) === 0n)) continue;
      const w = P.buscaSinEjecutar((c.childForFieldName("declarator").type === "identifier" ? c.childForFieldName("declarator").text : ""), v);
      const t = w && sinConst(w.tipo);
      if (!t || t.k !== "struct" || t.union || !t.campos || x.length >= t.campos.length) continue;
      const campo = t.campos[x.length];
      const nombreT = tn.type === "struct_specifier" ? tn.childForFieldName("name") : tn;
      if (!nombreT || !campo.nodo) continue;
      avisa(v.endIndex, { lugar: enNodo(nombreT), msg: `missing initializer for field '${campo.nombre}' of '${nombreGcc(t)}'`, flag: "-Wmissing-field-initializers",
        notas: [nota(lugar(campo.nodo), `'${campo.nombre}' declared here`)] }, d);
    }
  }
  // switch con un enum sin todos sus valores (-Wswitch)
  for (const s of descendientes(raiz, "switch_statement")) {
    const t = tipo(s.childForFieldName("condition"));
    const e = t && sinConst(t);
    if (!e || !e.valoresEnum) continue;
    const casos = descendientes(s.childForFieldName("body"), "case_statement").filter(c => c.parent.id === s.childForFieldName("body").id);
    if (casos.some(c => !c.childForFieldName("value"))) continue;
    const vistos = new Set(casos.map(c => c.childForFieldName("value").text));
    const valores = new Set(casos.map(c => { const k = P.valorEnum(c.childForFieldName("value")); return k === null ? null : String(k); }));
    for (const [nombre, valor] of e.valoresEnum)
      if (!vistos.has(nombre) && !valores.has(String(valor)))
        avisa(s.endIndex, { lugar: lugar(s.child(0), s.child(0), s.child(0)), msg: `enumeration value '${nombre}' not handled in switch`, flag: "-Wswitch" }, s);
  }
  // sangría que engaña: if (c) a(); b(); con b alineado con a
  for (const n of descendientes(raiz, "if_statement", "while_statement", "for_statement")) {
    const cuerpo = n.childForFieldName(n.type === "if_statement" ? "consequence" : "body");
    if (!cuerpo || cuerpo.type === "compound_statement" || n.type === "if_statement" && n.childForFieldName("alternative")) continue;
    const sig = n.nextNamedSibling;
    if (!sig || sig.type === "comment") continue;
    if (cuerpo.startPosition.row === n.startPosition.row || sig.startPosition.row <= cuerpo.endPosition.row) continue;
    const a = pos(cuerpo), b = pos(sig), c = pos(n);
    if (!a || !b || !c || a.c !== b.c || b.c === c.c) continue;
    const kw = n.child(0), primera = sig.firstChild && sig.firstChild.childCount ? sig.firstChild.firstChild || sig.firstChild : sig.firstChild || sig;
    avisa(sig.startIndex, { lugar: lugar(kw, kw, kw), msg: `this '${kw.type}' clause does not guard...`, flag: "-Wmisleading-indentation",
      notas: [nota(lugar(primera, primera, primera), `...this statement, but the latter is misleadingly indented as if it were guarded by the '${kw.type}'`)] }, n);
  }
  // los formatos de printf y scanf
  for (const c of descendientes(raiz, "call_expression")) formatos(c);
  // una variable que cambia dos veces, o cambia y se lee, sin un punto de secuencia en medio (-Wsequence-point)
  for (const e of completas(raiz)) secuencia(e);
  // char s[4] = "Hola": el texto no cabe con su \0, o no cabe
  for (const d of descendientes(raiz, "init_declarator")) {
    const dd = d.childForFieldName("declarator"), v = d.childForFieldName("value");
    if (dd.type !== "array_declarator" || !dd.childForFieldName("size") || !v || v.type !== "string_literal") continue;
    const k = valorEntero(dd.childForFieldName("size"));
    const t = P.buscaSinEjecutar((dd.childForFieldName("declarator") || {}).text, v);
    if (k === null || !t || sinConst(t.tipo).k !== "arr") continue;
    const el = base(sinConst(sinConst(t.tipo).de));
    if (el.k !== "ent" || el.tam !== 1) continue;
    const L = P.bytesLiteral(v).length;
    if (BigInt(L - 1) === k)
      avisa(v.endIndex, { lugar: enNodo(v), msg: `initializer-string for array of '${nombreGcc(el)}' truncates NUL terminator but destination lacks 'nonstring' attribute (${L} chars into ${k} available)`, flag: "-Wunterminated-string-initialization" }, d);
    else if (BigInt(L - 1) > k)
      avisa(v.endIndex, { lugar: enNodo(v), msg: `initializer-string for array of '${nombreGcc(el)}' is too long (${L} chars into ${k} available)` }, d);
  }

  // las expresiones completas (después de cada una hay un punto de secuencia)
  function completas(r) {
    const out = [];
    for (const n of descendientes(r, "expression_statement", "return_statement", "init_declarator", "if_statement", "while_statement", "do_statement", "for_statement", "switch_statement")) {
      if (n.type === "init_declarator") { if (n.childForFieldName("value")) out.push(n.childForFieldName("value")); continue; }
      if (n.type === "expression_statement" || n.type === "return_statement") { if (n.namedChildren[0]) out.push(n.namedChildren[0]); continue; }
      for (const k of ["condition", "initializer", "update"]) { const x = n.childForFieldName(k); if (x && x.type !== "declaration") out.push(x); }
    }
    return out;
  }
  function secuencia(e) {
    const accesos = [];
    for (const id of descendientes(e, "identifier")) {
      const v = P.buscaSinEjecutar(id.text, id);
      if (!v || sinConst(v.tipo).k === "arr" || sinConst(v.tipo).k === "struct") continue;
      if (id.parent.type === "call_expression" && id.parent.childForFieldName("function").id === id.id) continue;
      let x = id, p = id.parent;
      while (p && p.type === "parenthesized_expression") { x = p; p = p.parent; }
      const escribe = p && (p.type === "update_expression" ? p : p.type === "assignment_expression" && p.childForFieldName("left").id === x.id ? p : null);
      accesos.push({ v, id, escribe });
    }
    const avisados = new Set();
    // ¿hay un punto de secuencia entre a y b? (&&, ||, ?:, la coma)
    const separados = (a, b) => {
      let c = a; while (!dentro(b, c)) c = c.parent;
      if (c.type === "binary_expression" && ["&&", "||"].includes(op(c).type)) return true;
      return c.type === "conditional_expression" || c.type === "comma_expression";
    };
    for (const a of accesos) {
      if (!a.escribe || avisados.has(a.v)) continue;
      for (const b of accesos) {
        if (b === a || b.v !== a.v || avisados.has(a.v)) continue;
        if (separados(a.escribe, b.id)) continue;
        if (b.escribe) {
          if (b.escribe.id === a.escribe.id) continue;
          // dos cambios: avisa en el de fuera, o en el de después
          const fuera = dentro(b.escribe, a.escribe) ? a.escribe : dentro(a.escribe, b.escribe) ? b.escribe : (a.escribe.startIndex > b.escribe.startIndex ? a.escribe : b.escribe);
          if (fuera !== a.escribe) continue;
          avisados.add(a.v);
          avisa(e.endIndex, { lugar: lugarExpresion(fuera), msg: `operation on '${a.v.nombre}' may be undefined`, flag: "-Wsequence-point" }, e);
        } else if (a.escribe.type === "update_expression" || op(a.escribe).type !== "=") {
          if (dentro(b.id, a.escribe)) continue;
          avisados.add(a.v);
          avisa(e.endIndex, { lugar: lugarExpresion(a.escribe), msg: `operation on '${a.v.nombre}' may be undefined`, flag: "-Wsequence-point" }, e);
        }
      }
    }
  }

  function formatos(c) {
    const f = c.childForFieldName("function");
    if (f.type !== "identifier" || P.funciones.has(f.text)) return;
    const pf = { printf: 0, fprintf: 1, sprintf: 1, snprintf: 2, dprintf: 1 }[f.text], sf = { scanf: 0, fscanf: 1, sscanf: 1 }[f.text];
    const k = pf ?? sf;
    if (k === undefined) return;
    const args = c.childForFieldName("arguments").namedChildren.filter(a => a.type !== "comment");
    const fmt = args[k];
    if (!fmt) return;
    const lit = sinParentesis(fmt);
    if (lit.type !== "string_literal") {
      if (lit.type !== "concatenated_string" && args.length === k + 1 && pf !== undefined && f.text !== "snprintf")
        avisa(c.endIndex, { lugar: enNodo(f), msg: "format not a string literal and no format arguments", flag: "-Wformat-security" }, c);
      return;
    }
    const cuerpo = lit.namedChildren.filter(x => x.type === "string_content" || x.type === "escape_sequence");
    // el texto con la columna de cada carácter
    const cars = [];
    for (const x of cuerpo) {
      const p = pos(x);
      if (!p) return;
      if (x.type === "escape_sequence") cars.push({ ch: "\\", c: p.c, esc: true }); else for (let i = 0; i < x.text.length; i++) cars.push({ ch: x.text[i], c: p.c + i });
    }
    let n = 0;   // argumentos usados
    for (let i = 0; i < cars.length; i++) {
      if (cars[i].ch !== "%") continue;
      let j = i + 1;
      const txt = () => cars.slice(i, j + 1).map(x => x.ch).join("");
      if (cars[j] && cars[j].ch === "%") { i = j; continue; }
      let banderas = "", ancho = "", prec = "", largo = "";
      while (cars[j] && "-+ #0".includes(cars[j].ch)) banderas += cars[j++].ch;
      if (cars[j] && cars[j].ch === "*") { ancho = "*"; j++; } else while (cars[j] && /\d/.test(cars[j].ch)) ancho += cars[j++].ch;
      if (cars[j] && cars[j].ch === ".") { prec = "."; j++; if (cars[j] && cars[j].ch === "*") { prec += "*"; j++; } else while (cars[j] && /\d/.test(cars[j].ch)) prec += cars[j++].ch; }
      while (cars[j] && "hlLqjzt".includes(cars[j].ch)) largo += cars[j++].ch;
      if (!cars[j]) return;
      const conv = cars[j].ch;
      if (sf !== undefined && conv === "[") return;   // %[…]: no lo mira
      if (ancho === "*" || prec.includes("*")) return;   // anchos con argumento: no los mira
      if (!"diouxXbBcsfeEgGaApn".includes(conv) || cars[j].esc) {
        avisa(c.endIndex - 0.5, { lugar: { l: pos(fmt).l, c: cars[j].c }, msg: `unknown conversion type character '${conv}' in format`, flag: "-Wformat=" }, c);
        break;
      }
      const esperado = tipoFormato(conv, largo, sf !== undefined);
      if (!esperado) return;
      const directiva = { l: pos(fmt).l, c: cars[j].c, tramos: [[cars[i].c, cars[j].c]] };
      const textoDir = "%" + largo + conv;
      const arg = args[k + 1 + n];
      n++;
      if (!arg) {
        avisa(c.endIndex - 0.5, { lugar: directiva, msg: `format '${textoDir}' expects a matching '${esperado.nombre}' argument`, flag: "-Wformat=",
          etiquetas: [{ col: cars[j].c, texto: esperado.nombre }] }, c);
        continue;
      }
      let ta = tipo(arg);
      if (!ta) continue;
      ta = sinConst(ta);
      if (ta.k === "arr") ta = { k: "ptr", a: ta.de, tam: 8 };
      else if (ta.k === "fun") continue;
      else if (pf !== undefined) ta = promueveArg(ta);
      if (!encaja(esperado, ta)) {
        const pa = pos(arg), qa = fin(arg);
        const ca = pos(caretDe(arg)) || pa;
        const et = [{ col: cars[j].c, texto: esperado.nombre }, { col: ca.l === pa.l ? ca.c : pa.c, texto: etiqueta(ta), tramo: [pa.c, qa.l === pa.l ? qa.c : pa.c] }];
        const arreglo = sf === undefined ? corrige(banderas + ancho + prec, conv, ta) : corrigeScanf(conv, ta);
        avisa(c.endIndex - 0.5, { lugar: directiva, msg: `format '${textoDir}' expects argument of type '${esperado.mensaje || esperado.nombre}', but argument ${k + 2 + n - 1} has type ${citado(ta)}`, flag: "-Wformat=",
          etiquetas: et, arreglo: arreglo ? [{ col: cars[i].c, texto: arreglo }] : null }, c);
      }
    }
    if (n >= 0 && args.length > k + 1 + n)
      avisa(c.endIndex - 0.4, { lugar: enNodo(fmt), msg: "too many arguments for format", flag: "-Wformat-extra-args" }, c);
  }

  // ── variables y parámetros sin usar: al cerrar cada bloque, de abajo arriba; los parámetros, al final ──
  for (const fn of funciones) {
    const vars = P.variablesDe(fn);
    const cuerpo = fn.childForFieldName("body");
    for (const v of vars) {
      if (v.static && !v.local) continue;
      const usos = referencias(cuerpo, v, vars);
      const leidas = usos.filter(u => !soloEscribe(u, v));
      let msg = null;
      if (!usos.length) msg = v.param ? `unused parameter '${v.nombre}'` : `unused variable '${v.nombre}'`;
      else if (!leidas.length && !v.decl?.childForFieldName?.("value") === false) msg = null;
      if (!msg && usos.length && !leidas.length) msg = v.param ? `parameter '${v.nombre}' set but not used` : `variable '${v.nombre}' set but not used`;
      if (!msg) continue;
      const flag = v.param ? (msg.startsWith("unused") ? "-Wunused-parameter" : "-Wunused-but-set-parameter") : (msg.startsWith("unused") ? "-Wunused-variable" : "-Wunused-but-set-variable");
      const ambito = v.param ? cuerpo : (v.ambito || cuerpo);
      const orden = v.param ? cuerpo.endIndex + 0.5 : ambito.endIndex - 0.5;
      const en = v.param ? lugar(v.nodoNombre, v.declaracion, v.declaracion) : enNodo(v.nodoNombre);
      avisa(orden + (v.param ? v.indice * 1e-9 : -v.indice * 1e-9), { lugar: en, msg, flag }, v.nodoNombre);
    }
  }

  // ── 2 a 5: por función ──
  for (const fn of funciones) {
    const nombre = nombreDe(fn), cuerpo = fn.childForFieldName("body");
    const vars = P.variablesDe(fn);
    // 2. case que sigue al anterior sin break (-Wimplicit-fallthrough)
    for (const s of descendientes(cuerpo, "switch_statement")) {
      const casos = s.childForFieldName("body").namedChildren.filter(c => c.type === "case_statement");
      for (let i = 0; i + 1 < casos.length; i++) {
        const sents = casos[i].namedChildren.filter(x => x.type !== "comment" && x.id !== (casos[i].childForFieldName("value") || {}).id);
        if (!sents.length) continue;
        const ultima = sents[sents.length - 1];
        if (!puedeSeguir(ultima)) continue;
        if (comentarioFallthrough(casos[i], casos[i + 1])) continue;
        const ult = ultimaSentencia(ultima);
        const l = lugarSentencia(ult);
        const kw = casos[i + 1].child(0);
        if (l) etapa(fn, 0, conNotas({ lugar: l, msg: "this statement may fall through", flag: "-Wimplicit-fallthrough=" }, nota(lugar(kw, kw, kw), "here")));
      }
    }
    // 2. el final de una función que devuelve algo, alcanzable (-Wreturn-type)
    const tf = P.funciones.get(nombre);
    if (tf && tf.tipo.ret.k !== "void" && nombre !== "main" && puedeSeguir(cuerpo)) {
      const llave = cuerpo.lastChild;
      etapa(fn, 1, { lugar: lugar(llave), msg: "control reaches end of non-void function", flag: "-Wreturn-type" });
    }
    // 4. snprintf que se corta (-Wformat-truncation)
    for (const c of descendientes(cuerpo, "call_expression")) truncado(fn, c, vars);
    // 4. variables que se leen sin haber recibido valor (-Wuninitialized, -Wmaybe-uninitialized)
    for (const v of vars) {
      if (v.param || v.static || v.global || v.decl.type === "init_declarator" || !["ent", "real", "ptr", "bool"].includes(base(sinConst(v.tipo)).k)) continue;
      const refs = referencias(cuerpo, v, vars);
      if (refs.some(r => tomaDireccion(r))) continue;
      const primera = refs[0];
      if (!primera || soloEscribe(primera, v) || escribeAntes(primera)) continue;
      if (enBucleConEscritura(primera, refs, v)) continue;
      const l = lugarLectura(primera);
      if (!l) continue;
      const seguro = !condicional(primera, cuerpo);
      etapa(fn, 3, conNotas({ lugar: l, msg: `'${v.nombre}' ${seguro ? "is" : "may be"} used uninitialized`, flag: seguro ? "-Wuninitialized" : "-Wmaybe-uninitialized" },
        nota(enNodo(v.nodoNombre), `'${v.nombre}' was declared here`)));
    }
    // 4. un puntero usado después de free (-Wuse-after-free)
    for (const c of descendientes(cuerpo, "call_expression")) despuesDeFree(fn, c, vars, cuerpo);
    // 4b. una función que se llama a sí misma siempre (-Winfinite-recursion)
    const recursiva = llamadaSiempre(cuerpo, nombre);
    if (recursiva) {
      const id = descendientes(fn.childForFieldName("declarator"), "identifier").find(i => i.text === nombre);
      etapa(fn, 4, conNotas({ lugar: enNodo(id), msg: "infinite recursion detected", flag: "-Winfinite-recursion" }, nota(enNodo(recursiva), "recursive call")));
    }
    // 5. strcpy que no cabe y free de lo que no es del montón
    for (const c of descendientes(cuerpo, "call_expression")) generaCodigo(fn, c);
  }

  // ── 3. funciones y variables static sin usar ──
  const statics = [];
  for (const n of raiz.namedChildren) {
    const st = n.children.some(c => c.type === "storage_class_specifier" && c.text === "static");
    if (!st) continue;
    if (n.type === "function_definition") {
      const nombre = nombreDe(n);
      if (!usado(raiz, nombre, n)) { const id = descendientes(n.childForFieldName("declarator"), "identifier").find(i => i.text === nombre); statics.push({ i: n.startIndex, d: { lugar: enNodo(id), msg: `'${nombre}' defined but not used`, flag: "-Wunused-function", funcion: null, nivel: "warning" } }); }
    } else if (n.type === "declaration") {
      for (const d of n.childrenForFieldName("declarator")) {
        let id = d.type === "init_declarator" ? d.childForFieldName("declarator") : d;
        while (id && id.type !== "identifier") id = id.childForFieldName("declarator");
        if (!id || n.text.includes("(") && !d.childForFieldName("value") && d.type === "function_declarator") continue;
        if (!usado(raiz, id.text, n)) statics.push({ i: d.startIndex, d: { lugar: enNodo(id), msg: `'${id.text}' defined but not used`, flag: "-Wunused-variable", funcion: null, nivel: "warning" } });
      }
    }
  }
  statics.sort((a, b) => b.i - a.i).forEach(s => arriba.push(s.d));

  // ── el orden de GCC ──
  lectura.sort((a, b) => a.orden - b.orden || a.sub - b.sub);
  const todos = [];
  const pon = d => { if (!d || !d.lugar) return; todos.push(d); for (const n of d.notas || []) if (n && n.lugar) { n.funcion = d.funcion; n.nivel ||= "note"; todos.push(n); } };
  for (const { d } of lectura) pon(d);
  const conErrores = errores.length > 0;
  if (!conErrores) {
    for (const fn of funciones) { const e = porFuncion.get(fn.id); if (e) [...e[0], ...e[1]].forEach(pon); }
    arriba.forEach(pon);
    for (const fn of funciones) { const e = porFuncion.get(fn.id); if (e) e[3].forEach(pon); }
    for (const fn of funciones) { const e = porFuncion.get(fn.id); if (e) e[4].forEach(pon); }
    for (const fn of funciones) { const e = porFuncion.get(fn.id); if (e) e[5].forEach(pon); }
  }
  return todos;

  // ── ayudas que necesitan P ──
  // los nombres que GCC mira al sugerir «did you mean …?», en su orden: los del bloque más interior
  // primero, y en cada ámbito del último declarado al primero; luego los del archivo y los de las cabeceras
  function candidatos(nodo, soloFunciones) {
    const out = [];
    const f = funcionDe(nodo);
    if (!soloFunciones && f) {
      const vis = P.variablesDe(f).filter(v => v.param || ((!v.ambito || dentro(nodo, v.ambito)) && v.indice < nodo.startIndex));
      vis.sort((a, b) => b.indice - a.indice).forEach(v => out.push(v.nombre));
    }
    const arriba = [];
    for (const n of raiz.namedChildren) {
      if (n.type === "function_definition") arriba.push(nombreDe(n));
      else if (n.type === "declaration") for (const d of n.childrenForFieldName("declarator")) {
        let id = d; while (id && id.type !== "identifier") id = id.childForFieldName("declarator");
        const esF = descendientes(d, "function_declarator").length > 0;
        if (id && (!soloFunciones || esF)) arriba.push(id.text);
      }
    }
    out.push(...arriba.reverse());
    for (const h of [...P.incluidos].reverse()) {
      out.push(...(DECLARADOS[h] || []).slice().reverse());
      if (!soloFunciones) out.push(...(VARIABLES[h] || []).slice().reverse());
    }
    return [...new Set(out)].filter(x => x && !/^_/.test(x));
  }
  // ¿se llama la función a sí misma antes de poder salir? (la primera llamada que se hace siempre)
  function llamadaSiempre(cuerpo, nombre) {
    for (const st of cuerpo.namedChildren) {
      if (st.type === "comment") continue;
      const c = descendientes(st, "call_expression").find(c => c.childForFieldName("function").type === "identifier" &&
        c.childForFieldName("function").text === nombre && !condicional(c, cuerpo));
      if (c) return c;
      if (salta(st)) return null;
    }
    return null;
  }
  function referencias(cuerpo, v, vars) {
    return descendientes(cuerpo, "identifier").filter(n => {
      if (n.text !== v.nombre) return false;
      const p = n.parent;
      if (p.type === "init_declarator" && p.childForFieldName("declarator").id === n.id) return false;
      if (p.type.endsWith("declarator") && p.childForFieldName("declarator")?.id === n.id || p.type === "field_expression" && p.childForFieldName("field").id === n.id) return false;
      if (p.type === "call_expression" && p.childForFieldName("function").id === n.id && P.funciones.has(n.text) && !vars.some(w => w.nombre === n.text)) return false;
      if (erroneos.has(p.id) && !(padre(p) && padre(p).type === "assignment_expression" && padre(p).childForFieldName("left").id === p.id)) return false;
      return P.buscaSinEjecutar(n.text, n) === v;
    });
  }
  // ¿esta mención solo le da valor? (x = …; o, en un array o struct, a[i] = … y s.c = …)
  function soloEscribe(n, v) {
    let x = n, p = n.parent;
    if (erroneos.has(p.id)) return true;
    const agregado = ["arr", "struct"].includes(sinConst(v.tipo).k);
    while (agregado && p && (p.type === "subscript_expression" && p.childForFieldName("argument").id === x.id || p.type === "field_expression" && p.childForFieldName("operator").type === "." && p.childForFieldName("argument").id === x.id || p.type === "parenthesized_expression")) { x = p; p = p.parent; }
    if (!(p.type === "assignment_expression" && p.childForFieldName("left").id === x.id && op(p).type === "=" && (x === n || agregado))) return false;
    // si se usa el valor de la asignación (if (a[0] = 2)), GCC lo cuenta como leído
    let q = p, r = p.parent;
    while (r && r.type === "parenthesized_expression") { q = r; r = r.parent; }
    return r.type === "expression_statement" || r.type === "comma_expression" && r.childForFieldName("left")?.id === q.id ||
      r.type === "for_statement" && (r.childForFieldName("initializer")?.id === q.id || r.childForFieldName("update")?.id === q.id);
  }
  function tomaDireccion(n) {
    let x = n, p = n.parent;
    while (p && (p.type === "parenthesized_expression" || p.type === "subscript_expression" || p.type === "field_expression")) { x = p; p = p.parent; }
    return p && p.type === "pointer_expression" && p.child(0).type === "&";
  }
  function escribeAntes() { return false; }
  // x += …, x++, ++x: lee y escribe
  function escribe(r) {
    let x = r, p = r.parent;
    while (p && p.type === "parenthesized_expression") { x = p; p = p.parent; }
    return p && (p.type === "update_expression" || p.type === "assignment_expression" && p.childForFieldName("left").id === x.id);
  }
  function enBucleConEscritura(n, refs, v) {
    for (let p = n.parent; p; p = p.parent)
      if (["for_statement", "while_statement", "do_statement"].includes(p.type) && refs.some(r => dentro(r, p) && (soloEscribe(r, v) || escribe(r)))) return true;
    return false;
  }
  function usado(raiz, nombre, def) {
    return descendientes(raiz, "identifier").some(i => i.text === nombre && !dentro(i, def.type === "function_definition" ? def.childForFieldName("declarator") : def));
  }
  function truncado(fn, c, vars) {
    const f = c.childForFieldName("function");
    if (f.type !== "identifier" || f.text !== "snprintf" || P.funciones.has("snprintf")) return;
    const a = c.childForFieldName("arguments").namedChildren;
    if (a.length < 3) return;
    const dst = sinParentesis(a[0]), tam = sinParentesis(a[1]), fmt = sinParentesis(a[2]);
    if (fmt.type !== "string_literal") return;
    let n = null;
    if (tam.type === "sizeof_expression") { const t = tipo(tam.childForFieldName("value") || tam.namedChildren[0]); if (t) n = sinConst(t).tam; }
    else n = valorEntero(tam) !== null ? Number(valorEntero(tam)) : null;
    if (!n) return;
    const texto = P.bytesLiteral(fmt);   // con su \0
    let escrito = 0, arg = 3;
    const cont = fmt.namedChildren.filter(x => x.type === "string_content" || x.type === "escape_sequence");
    const fuente = cont.map(x => x.type === "escape_sequence" ? "\u0000" : x.text).join("");
    void texto;
    for (let i = 0; i < fuente.length; i++) {
      if (fuente[i] !== "%") { escrito++; continue; }
      if (fuente[i + 1] === "%") { escrito++; i++; continue; }
      if (fuente[i + 1] !== "s") return;
      const s = a[arg] && sinParentesis(a[arg]);
      if (!s || s.type !== "string_literal") return;
      const largo = P.bytesLiteral(s).length - 1;
      if (escrito + largo >= n && escrito < n) {
        const total = (() => { let t = escrito + largo; return t; })();
        const resto = restoFormato(fuente.slice(i + 2), a.slice(arg + 1));
        if (resto === null) return;
        const p = pos(fmt), col = colDeFormato(fmt, i);
        if (!p || col === null) return;
        const pa = pos(a[arg]), qa = fin(a[arg]);
        const dir = { l: p.l, c: col, tramos: [[col, col + 1]] };
        const d = { lugar: dir, msg: `'%s' directive output truncated writing ${largo} bytes into a region of size ${n - escrito}`, flag: "-Wformat-truncation=",
          etiquetas: [], otrosTramos: pa && qa && pa.l === p.l ? [[pa.c, qa.c]] : [] };
        dir.tramos.push(...d.otrosTramos);
        etapa(fn, 3, conNotas(d, nota(lugar(f, c, c), `'snprintf' output ${total + resto + 1} bytes into a destination of size ${n}`)));
        return;
      }
      escrito += largo; arg++; i++;
    }
    function restoFormato(s, args) {
      let t = 0, k = 0;
      for (let i = 0; i < s.length; i++) {
        if (s[i] !== "%") { t++; continue; }
        if (s[i + 1] === "%") { t++; i++; continue; }
        if (s[i + 1] !== "s" || !args[k] || sinParentesis(args[k]).type !== "string_literal") return null;
        t += P.bytesLiteral(sinParentesis(args[k++])).length - 1; i++;
      }
      return t;
    }
    void dst; void vars;
  }
  function colDeFormato(fmt, i) {
    let k = 0;
    for (const x of fmt.namedChildren.filter(x => x.type === "string_content" || x.type === "escape_sequence")) {
      const p = pos(x);
      if (!p) return null;
      if (x.type === "escape_sequence") { if (k === i) return p.c; k++; continue; }
      if (i < k + x.text.length) return p.c + (i - k);
      k += x.text.length;
    }
    return null;
  }
  function despuesDeFree(fn, c, vars, cuerpo) {
    const f = c.childForFieldName("function");
    if (f.type !== "identifier" || f.text !== "free" || P.funciones.has("free")) return;
    const a = c.childForFieldName("arguments").namedChildren[0];
    const x = a && sinParentesis(a);
    if (!x || x.type !== "identifier") return;
    const v = P.buscaSinEjecutar(x.text, x);
    if (!v || sinConst(v.tipo).k !== "ptr") return;
    const stmtFree = sentenciaDe(c);
    // free(p) en el cuerpo de un for que en su parte de actualizar lee p (p = p->sig)
    let F = c.parent;
    while (F && F.type !== "for_statement" && F.type !== "function_definition") F = F.parent;
    if (F && F.type === "for_statement" && F.childForFieldName("update") && dentro(c, F.childForFieldName("body"))) {
      const act = F.childForFieldName("update");
      const leeEn = referencias(act, v, vars).some(r => !(asigna(r)));
      const despues = referencias(F.childForFieldName("body"), v, vars).some(r => r.startIndex > c.endIndex);
      if (leeEn && !despues) {
        const cuerpoF = F.childForFieldName("body");
        const ultima = cuerpoF.type === "compound_statement" ? cuerpoF.namedChildren.filter(x => x.type !== "comment").pop() : cuerpoF;
        const s = c.parent.type === "expression_statement" ? c.parent : null;
        const seguro = s && ultima && s.id === ultima.id;
        const e = act.type === "comma_expression" ? act.namedChildren.find(x => referencias(x, v, vars).length) : act;
        const l = lugarExpresion(sinParentesis(e));
        if (l) etapa(fn, 3, conNotas({ lugar: l, msg: `pointer '${v.nombre}' ${seguro ? "" : "may be "}used after 'free'`, flag: "-Wuse-after-free" }, nota(lugar(f, c, c), "call to 'free' here")));
        return;
      }
    }
    if (!stmtFree || stmtFree.parent.type !== "compound_statement") return;
    // lo que viene detrás, en el mismo bloque, hasta que el puntero recibe otro valor
    const refs = referencias(cuerpo, v, vars).filter(r => r.startIndex > c.endIndex);
    for (const r of refs) {
      if (asigna(r)) return;
      if (esComparacion(r)) continue;
      const s = sentenciaDe(r);
      if (!s) return;
      let enMismo = s.parent.id === stmtFree.parent.id;
      let k = stmtFree.nextNamedSibling, puede = false;
      if (!enMismo) { if (!dentro(s, stmtFree.parent)) return; }
      // entre las dos, ¿algo que pueda saltar fuera?
      let alto = s;
      while (alto.parent.id !== stmtFree.parent.id) alto = alto.parent;
      for (; k && k.id !== alto.id; k = k.nextNamedSibling) if (salta(k)) puede = true;
      if (alto.id !== s.id) puede = true;
      const l = lugarUso(r, s);
      if (!l) return;
      etapa(fn, 3, conNotas({ lugar: l, msg: `pointer '${v.nombre}' ${puede ? "may be " : ""}used after 'free'`, flag: "-Wuse-after-free" },
        nota(lugar(f, c, c), "call to 'free' here")));
      return;
    }
  }
  function generaCodigo(fn, c) {
    const f = c.childForFieldName("function");
    if (f.type !== "identifier" || P.funciones.has(f.text)) return;
    const a = c.childForFieldName("arguments").namedChildren;
    if ((f.text === "strcpy" || f.text === "strcat") && a.length === 2) {   // strcat: GCC no mira lo que ya había
      const d = sinParentesis(a[0]), s = sinParentesis(a[1]);
      if (d.type !== "identifier" || s.type !== "string_literal") return;
      const v = P.buscaSinEjecutar(d.text, d), t = v && sinConst(v.tipo);
      if (!t || t.k !== "arr" || v.param) return;
      const n = P.bytesLiteral(s).length;
      if (n > t.tam)
        etapa(fn, 5, conNotas({ lugar: enNodo(c), msg: `'__builtin_memcpy' writing ${n} bytes into a region of size ${t.tam} overflows the destination`, flag: "-Wstringop-overflow=" },
          nota(enNodo(v.nodoNombre), `destination object '${v.nombre}' of size ${t.tam}`)));
    }
    if (f.text === "free" && a.length === 1) {
      const x = sinParentesis(a[0]);
      let id = null;
      if (x.type === "pointer_expression" && x.child(0).type === "&" && sinParentesis(x.childForFieldName("argument")).type === "identifier") id = sinParentesis(x.childForFieldName("argument"));
      else if (x.type === "identifier") {
        const v = P.buscaSinEjecutar(x.text, x);
        if (v && sinConst(v.tipo).k === "arr") id = x;
        // un puntero que recibió &x al declararlo y no ha cambiado desde entonces
        else if (v && v.local && !v.static && v.decl.type === "init_declarator" && !descendientes(fn.childForFieldName("body"), "assignment_expression", "update_expression")
          .some(a => { const iz = sinParentesis(a.childForFieldName("left") || a.childForFieldName("argument")); return iz.type === "identifier" && iz.text === v.nombre && a.startIndex < c.startIndex; })) {
          const ini = sinParentesis(v.decl.childForFieldName("value"));
          if (ini.type === "pointer_expression" && ini.child(0).type === "&" && sinParentesis(ini.childForFieldName("argument")).type === "identifier") id = sinParentesis(ini.childForFieldName("argument"));
          else if (ini.type === "identifier") { const w = P.buscaSinEjecutar(ini.text, ini); if (w && sinConst(w.tipo).k === "arr") id = ini; }
        }
      }
      if (!id) return;
      const v = P.buscaSinEjecutar(id.text, id);
      if (!v || v.param) return;
      etapa(fn, 5, conNotas({ lugar: enNodo(c), msg: `'free' called on unallocated object '${v.nombre}'`, flag: "-Wfree-nonheap-object" },
        nota(enNodo(v.nodoNombre), "declared here")));
    }
  }
}

// las funciones de GCC (built-in) cuya declaración implícita, int f(), no va con la de verdad
const INCOMPATIBLES = new Set(("printf fprintf sprintf snprintf scanf fscanf sscanf vprintf vfprintf malloc calloc realloc free exit abort _Exit " +
  "strlen strcpy strncpy strcat strncat strchr strrchr strstr strdup strndup strpbrk strspn strcspn memcpy memmove memset memchr " +
  "sqrt pow fabs floor ceil round trunc sin cos tan asin acos atan atan2 exp log log10 log2 fmod hypot cbrt labs llabs fwrite").split(" "));

// ── «did you mean …?»: la distancia de edición de GCC (spellcheck.cc) ──
const BASE = 2, MAYUS = 1;
function distancia(s, t) {
  if (!s.length) return BASE * t.length;
  if (!t.length) return BASE * s.length;
  let dos = null, uno = Array.from({ length: t.length + 1 }, (_, j) => j * BASE);
  for (let i = 0; i < s.length; i++) {
    const sig = [(i + 1) * BASE];
    for (let j = 0; j < t.length; j++) {
      const sust = s[i] === t[j] ? 0 : s[i].toLowerCase() === t[j].toLowerCase() ? MAYUS : BASE;
      let m = Math.min(sig[j] + BASE, uno[j + 1] + BASE, uno[j] + sust);
      if (i > 0 && j > 0 && s[i] === t[j - 1] && s[i - 1] === t[j]) m = Math.min(m, dos[j - 1] + BASE);
      sig.push(m);
    }
    dos = uno; uno = sig;
  }
  return uno[t.length];
}
function corte(a, b) {
  const max = Math.max(a, b), min = Math.min(a, b);
  if (max <= 1) return 0;
  if (max - min <= 1) return BASE * Math.max(Math.floor(max / 3), 1);
  return Math.floor(BASE * (max + 2) / 3);
}
function parecido(objetivo, candidatos) {
  let mejor = null, d = Infinity;
  for (const c of candidatos) { const x = distancia(objetivo, c); if (x < d) { d = x; mejor = c; } }
  if (!mejor || d > corte(objetivo.length, mejor.length) || d === 0) return null;
  return mejor;
}

// ── formatos ──
function tipoFormato(conv, largo, scanf) {
  const P = (t, nombre) => ({ ...t, nombre: nombre + " *", mensaje: nombre + " *", ptrA: t });
  const enteros = { "": "int", hh: "int", h: "int", l: "long int", ll: "long long int", z: "size_t", j: "intmax_t", t: "ptrdiff_t" };
  const sinS = { "": "unsigned int", hh: "unsigned int", h: "unsigned int", l: "long unsigned int", ll: "long long unsigned int", z: "size_t" };
  const real = (n) => ({ clase: "real", nombre: n });
  let r = null;
  if ("di".includes(conv)) r = { clase: "ent", tam: { "": 4, hh: 4, h: 4, l: 8, ll: 8, z: 8, j: 8, t: 8 }[largo], ll: largo === "ll", nombre: enteros[largo] };
  else if ("ouxXbB".includes(conv)) r = { clase: "ent", tam: { "": 4, hh: 4, h: 4, l: 8, ll: 8, z: 8 }[largo], ll: largo === "ll", nombre: sinS[largo] };
  else if (conv === "c") r = largo ? null : { clase: "ent", tam: 4, nombre: "int" };
  else if (conv === "s") r = largo ? null : { clase: "cadena", nombre: "char *" };
  else if ("feEgGaA".includes(conv)) r = largo === "L" ? null : scanf ? real(largo === "l" ? "double" : "float") : real("double");
  else if (conv === "p") r = { clase: "puntero", nombre: "void *" };
  else if (conv === "n") r = { clase: "ent", tam: 4, nombre: "int" };
  if (!r || r.tam === undefined && r.clase === "ent") return null;
  if (largo === "z" && r.clase === "ent") { r.mensaje = "size_t"; r.nombre = "long unsigned int"; }
  if (largo === "z" && "di".includes(conv)) { r.mensaje = "long int"; r.nombre = "long int"; }
  if (largo === "t" && r.clase === "ent") { r.mensaje = "ptrdiff_t"; r.nombre = "long int"; }
  if (largo === "j" && r.clase === "ent") { r.mensaje = "intmax_t"; r.nombre = "long int"; }
  if (scanf) {
    if (conv === "s" || conv === "c") return { clase: "pchar", nombre: "char *" };
    if (conv === "p") return { clase: "pp", nombre: "void **" };
    const nombreBase = r.clase === "real" ? r.nombre : r.mensaje || r.nombre;
    const sc = { "": 4, hh: 1, h: 2, l: 8, ll: 8, z: 8 };
    const tamS = r.clase === "real" ? (r.nombre === "double" ? 8 : 4) : sc[largo];
    const nb = r.clase === "ent" ? ({ hh: "di".includes(conv) ? "signed char" : "unsigned char", h: "di".includes(conv) ? "short int" : "short unsigned int" }[largo] || nombreBase) : nombreBase;
    return { clase: "pnum", real: r.clase === "real", tam: tamS, ll: largo === "ll", nombre: nb + " *", mensaje: (r.mensaje && largo === "z" ? "size_t" : nb) + " *" };
  }
  void P;
  return r;
}
function promueveArg(t) {
  const b = base(t);
  if (b.k === "bool" || b.k === "ent" && b.tam < 4) return T.int;
  if (b.k === "real" && b.tam === 4) return T.double;
  if (t.k === "enum" || t.valoresEnum) return T["unsigned int"];
  return t;
}
function encaja(e, t) {
  const b = base(sinConst(t));
  switch (e.clase) {
    case "ent": return b.k === "ent" && b.tam === e.tam && (!!e.ll === b.nombre.includes("long long"));
    case "real": return b.k === "real";
    case "cadena": return b.k === "ptr" && base(sinConst(b.a)).k === "ent" && base(sinConst(b.a)).tam === 1;
    case "puntero": return b.k === "ptr";
    case "pchar": return b.k === "ptr" && base(sinConst(b.a)).k === "ent" && base(sinConst(b.a)).tam === 1;
    case "pp": return b.k === "ptr";
    case "pnum": { if (b.k !== "ptr") return false; const a = base(sinConst(b.a)); return e.real ? a.k === "real" && a.tam === e.tam : a.k === "ent" && a.tam === e.tam && (!!e.ll === a.nombre.includes("long long")); }
  }
  return true;
}
// la corrección que propone GCC: el formato que sí va con el argumento
function corrige(resto, conv, t) {
  const b = base(sinConst(t));
  if (b.k === "real") return "%" + resto + "f";
  if (b.k === "ptr") {
    const a = base(sinConst(b.a));
    if (a.k === "ent" && a.tam === 1) return "%" + resto + "s";
    if (a.k === "ent" && a.tam === 4 && a.sig !== false) return "%" + resto + "ls";
    return "%" + resto + "p";
  }
  if (b.k === "ent") {
    const largo = b.tam === 8 ? (b.nombre.includes("long long") ? "ll" : "l") : "";
    return "%" + resto + largo + ("diouxX".includes(conv) ? conv : "d");
  }
  return null;
}
function corrigeScanf(conv, t) {
  const b = base(sinConst(t));
  if (b.k !== "ptr") return null;
  const a = base(sinConst(b.a));
  if (a.k === "real") return a.tam === 8 ? "%lf" : "%f";
  if (a.k === "ent" && a.tam > 1) return "%" + (a.tam === 8 ? (a.nombre.includes("long long") ? "ll" : "l") : a.tam === 2 ? "h" : "") + ("diouxX".includes(conv) ? conv : "d");
  return null;
}

// el punto de una expresión donde GCC pone su ^ (y las etiquetas): el operador, el [ de un índice…
function caretDe(e) {
  const x = sinParentesis(e);
  if (x !== e) return e;
  switch (e.type) {
    case "binary_expression": case "assignment_expression": case "field_expression": return op(e);
    case "subscript_expression": return e.children.find(c => c.type === "[") || e;
    case "update_expression": return e.firstChild.type === "++" || e.firstChild.type === "--" ? e : e.lastChild;
    default: return e;
  }
}

// ── el flujo del programa ──
const NORETURN = new Set(["exit", "abort", "_Exit", "quick_exit", "longjmp"]);
function salta(s) {
  if (!s) return false;
  if (["return_statement", "break_statement", "continue_statement", "goto_statement"].includes(s.type)) return true;
  return descendientes(s, "return_statement", "break_statement", "continue_statement", "goto_statement").length > 0 ||
    descendientes(s, "call_expression").some(c => NORETURN.has(c.childForFieldName("function").text));
}
// ¿puede el programa pasar de esta sentencia a la siguiente?
function puedeSeguir(s) {
  if (!s) return true;
  switch (s.type) {
    case "return_statement": case "break_statement": case "continue_statement": case "goto_statement": return false;
    case "expression_statement": { const e = s.namedChildren[0] && sinParentesis(s.namedChildren[0]); return !(e && e.type === "call_expression" && NORETURN.has(e.childForFieldName("function").text)); }
    case "compound_statement": { for (const x of s.namedChildren) if (x.type !== "comment" && !puedeSeguir(x)) return false; return true; }
    case "if_statement": { const alt = s.childForFieldName("alternative"); if (!alt) return true; const e = alt.type === "else_clause" ? alt.namedChildren[0] : alt; return puedeSeguir(s.childForFieldName("consequence")) || puedeSeguir(e); }
    case "while_statement": case "for_statement": case "do_statement": {
      const c = s.childForFieldName("condition");
      const siempre = !c || valorEntero(c.type === "parenthesized_expression" ? c.namedChildren[0] : c) > 0n || (c && /^\(?\s*true\s*\)?$/.test(c.text));
      if (!siempre) return true;
      return rompe(s.childForFieldName("body"));
    }
    case "switch_statement": {
      const cuerpo = s.childForFieldName("body");
      const casos = cuerpo.namedChildren.filter(c => c.type === "case_statement");
      if (!casos.some(c => !c.childForFieldName("value"))) return true;
      if (rompe(cuerpo)) return true;
      const ultimo = casos[casos.length - 1];
      return puedeSeguir({ type: "compound_statement", namedChildren: ultimo.namedChildren.filter(x => x.id !== (ultimo.childForFieldName("value") || {}).id) });
    }
    case "labeled_statement": return puedeSeguir(s.namedChildren[s.namedChildren.length - 1]);
    default: return true;
  }
}
// ¿hay un break que sale de este bucle o switch?
function rompe(n) {
  if (!n) return false;
  if (n.type === "break_statement") return true;
  if (["for_statement", "while_statement", "do_statement", "switch_statement"].includes(n.type)) return false;
  return n.namedChildren.some(rompe);
}
function ultimaSentencia(s) {
  if (s.type === "compound_statement") { const x = s.namedChildren.filter(y => y.type !== "comment"); return x.length ? ultimaSentencia(x[x.length - 1]) : s; }
  return s;
}
// /* fall through */ justo antes del case siguiente
function comentarioFallthrough(caso, sig) {
  const re = /^\s*(?:else,?\s*|intentional(?:ly)?\s*)?fall(?:s\s|\s|-)?thr(?:ough|u)[\s.!]*(?:-.*)?$/i;
  const coms = descendientes(caso, "comment").concat(caso.parent.namedChildren.filter(x => x.type === "comment" && x.startIndex > caso.startIndex && x.endIndex <= sig.startIndex));
  const ult = coms.filter(c => c.endIndex <= sig.startIndex).sort((a, b) => b.startIndex - a.startIndex)[0];
  if (!ult) return /\[\[fallthrough\]\]|__attribute__\s*\(\(\s*fallthrough\s*\)\)/.test(caso.text);
  const t = ult.text.replace(/^\/\*|\*\/$|^\/\//g, "");
  return re.test(t) || /\[\[fallthrough\]\]|__attribute__\s*\(\(\s*fallthrough\s*\)\)/.test(caso.text);
}
// dónde pone GCC una sentencia: la llamada en su nombre, la asignación en el =, x++ en el ++
function lugarSentencia(s) {
  if (s.type !== "expression_statement") return lugar(s.child(0));
  const e = sinParentesis(s.namedChildren[0]);
  if (!e) return null;
  return lugarExpresion(e);
}
function lugarExpresion(e) {
  switch (e.type) {
    case "call_expression": return lugar(e.childForFieldName("function"), e, e);
    case "assignment_expression": return lugar(op(e), e, e);
    case "update_expression": { const o = e.children.find(c => c.type === "++" || c.type === "--"); return lugar(o, e, e); }
    case "binary_expression": return lugar(op(e), e, e);
    default: return null;
  }
}
// la sentencia que lee una variable sin valor, como la ve GCC (GIMPLE)
function lugarLectura(id) {
  let x = id, p = padre(id);
  while (p && p.type === "parenthesized_expression") { x = p; p = p.parent; }
  if (!p) return null;
  if (p.type === "argument_list") return lugarExpresion(p.parent);
  if (p.type === "return_statement") return lugar(id);
  if (p.type === "init_declarator") return lugar(p.childForFieldName("declarator"));
  if (p.type === "assignment_expression" && p.childForFieldName("right").id === x.id) return lugarExpresion(p);
  if (p.type === "update_expression" || p.type === "assignment_expression") return lugarExpresion(p);
  if (p.type === "binary_expression") {
    const q = padre(p);
    if (q && q.type === "init_declarator") return lugar(q.childForFieldName("declarator"));
    if (q && q.type === "assignment_expression" && op(q).type === "=") return lugarExpresion(q);
    if (q && (q.type === "argument_list" || q.type === "return_statement")) return lugarExpresion(p);
    return null;
  }
  return null;
}
// ¿se ejecuta siempre? (no está dentro de un if, un bucle, un switch, la parte derecha de && o ||, ni un ?:)
function condicional(n, cuerpo) {
  for (let x = n, p = n.parent; p && p.id !== cuerpo.id; x = p, p = p.parent) {
    if (p.type === "if_statement" && p.childForFieldName("condition").id !== x.id) return true;
    if (["while_statement", "do_statement", "for_statement"].includes(p.type) && (p.childForFieldName("body") || {}).id === x.id) return true;
    if (p.type === "for_statement" && (p.childForFieldName("update") || {}).id === x.id) return true;
    if (p.type === "switch_statement" && p.childForFieldName("body").id === x.id) return true;
    if (p.type === "conditional_expression" && p.childForFieldName("condition").id !== x.id) return true;
    if (p.type === "binary_expression" && ["&&", "||"].includes(op(p).type) && p.childForFieldName("right").id === x.id) return true;
    if (p.type === "else_clause" || p.type === "case_statement") return true;
  }
  return false;
}
function sentenciaDe(n) {
  let s = n;
  while (s && !(s.parent && s.parent.type === "compound_statement")) s = s.parent;
  return s;
}
function asigna(r) {
  let x = r, p = r.parent;
  while (p && p.type === "parenthesized_expression") { x = p; p = p.parent; }
  return p && p.type === "assignment_expression" && p.childForFieldName("left").id === x.id;
}
function esComparacion(r) {
  let x = r, p = r.parent;
  while (p && p.type === "parenthesized_expression") { x = p; p = p.parent; }
  return p && p.type === "binary_expression" && IGUAL.includes(op(p).type) || p && ["if_statement", "while_statement"].includes(p.type) || p && p.type === "unary_expression" && p.child(0).type === "!";
}
function lugarUso(r, s) {
  if (s.type === "expression_statement") return lugarSentencia(s);
  if (s.type === "return_statement") return lugar(r);
  if (s.type === "declaration") { const d = s.childrenForFieldName("declarator").find(d => dentro(r, d)); return d && d.childForFieldName("declarator") ? lugar(d.childForFieldName("declarator")) : null; }
  return null;
}
