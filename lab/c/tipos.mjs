// tipos.mjs · los tipos de C en x86-64 (Linux, GCC): tamaño, alineación y el nombre con que los escribe gdb.

export const ent = (nombre, tam, sig, extra = {}) => ({ k: "ent", nombre, tam, align: tam, sig, ...extra });

export const T = {
  void: { k: "void", nombre: "void", tam: 1, align: 1 },
  _Bool: { k: "bool", nombre: "_Bool", tam: 1, align: 1, sig: false },
  char: ent("char", 1, true, { esChar: true }),
  "signed char": ent("signed char", 1, true, { esChar: true }),
  "unsigned char": ent("unsigned char", 1, false, { esChar: true }),
  short: ent("short", 2, true),
  "unsigned short": ent("unsigned short", 2, false),
  int: ent("int", 4, true),
  "unsigned int": ent("unsigned int", 4, false),
  long: ent("long", 8, true),
  "unsigned long": ent("unsigned long", 8, false),
  "long long": ent("long long", 8, true),
  "unsigned long long": ent("unsigned long long", 8, false),
  float: { k: "real", nombre: "float", tam: 4, align: 4 },
  double: { k: "real", nombre: "double", tam: 8, align: 8 },
};

// Los typedef de la biblioteca: gdb los escribe con su nombre
const alias = (nombre, base) => ({ ...base, nombre, base: base.nombre });
export const TYPEDEFS = {
  size_t: alias("size_t", T["unsigned long"]),
  ssize_t: alias("ssize_t", T.long),
  ptrdiff_t: alias("ptrdiff_t", T.long),
  intptr_t: alias("intptr_t", T.long),
  uintptr_t: alias("uintptr_t", T["unsigned long"]),
  int8_t: alias("int8_t", T["signed char"]),
  uint8_t: alias("uint8_t", T["unsigned char"]),
  int16_t: alias("int16_t", T.short),
  uint16_t: alias("uint16_t", T["unsigned short"]),
  int32_t: alias("int32_t", T.int),
  uint32_t: alias("uint32_t", T["unsigned int"]),
  int64_t: alias("int64_t", T.long),
  uint64_t: alias("uint64_t", T["unsigned long"]),
};

// El nombre de un tipo a partir de las palabras de su declaración (unsigned, long, int…)
export function tipoDePalabras(palabras) {
  const p = palabras.filter(x => x !== "signed" || palabras.includes("char"));
  const sinSigno = p.includes("unsigned");
  const largos = p.filter(x => x === "long").length;
  if (p.includes("char")) return p.includes("signed") ? T["signed char"] : sinSigno ? T["unsigned char"] : T.char;
  if (p.includes("short")) return sinSigno ? T["unsigned short"] : T.short;
  if (p.includes("double")) {
    if (largos) return null;   // long double: no
    return T.double;
  }
  if (p.includes("float")) return T.float;
  if (p.includes("_Bool") || p.includes("bool")) return T._Bool;
  if (p.includes("void")) return T.void;
  if (largos >= 2) return sinSigno ? T["unsigned long long"] : T["long long"];
  if (largos === 1) return sinSigno ? T["unsigned long"] : T.long;
  return sinSigno ? T["unsigned int"] : T.int;
}

export function nombrePuntero(a, cst = false) {
  const base = (cst ? "const " : "") + a.nombre;
  if (a.k === "arr") return a.de.nombre + " (*)[" + a.n + "]";
  if (a.k === "fun") return a.ret.nombre + " (*)(" + (a.params.length ? a.params.map(t => t.nombre).join(", ") : "void") + ")";
  return base + (a.k === "ptr" && !a.constante ? "*" : " *");
}
export const puntero = (a, cst = false) => ({ k: "ptr", a, tam: 8, align: 8, nombre: nombrePuntero(a, cst), constA: cst });
export const array = (de, n) => ({
  k: "arr", de, n, tam: de.tam * n,
  // GCC alinea a 16 los arrays de la pila de 16 bytes o más (ABI de x86-64)
  align: de.align, nombre: nombreArray(de, n),
});
function nombreArray(de, n) {
  if (de.k === "arr") { const i = de.nombre.indexOf("["); return de.nombre.slice(0, i) + "[" + n + "]" + de.nombre.slice(i); }
  return de.nombre + (de.k === "ptr" ? "[" : " [") + n + "]";
}
export const funcion = (ret, params, variadica = false) => ({ k: "fun", ret, params, variadica, tam: 1, align: 1, nombre: ret.nombre + " (" + (params.length ? params.map(t => t.nombre).join(", ") : "void") + ")" });

export const esEntero = t => t.k === "ent" || t.k === "bool";
export const esAritmetico = t => esEntero(t) || t.k === "real";
export const esEscalar = t => esAritmetico(t) || t.k === "ptr";

// La clase de una variable en la traza
export function clase(t) {
  if (t.k === "bool") return "bool";
  if (t.k === "ent") return t.tam === 1 && t.nombre.includes("char") ? "char" : "entero";
  if (t.k === "real") return "real";
  if (t.k === "ptr") return "puntero";
  if (t.k === "arr") return "array";
  if (t.k === "struct") return t.union ? "union" : "struct";
  return "otro";
}

// Promociones y conversiones aritméticas habituales
export function promueve(t) {
  if (t.k === "bool") return T.int;
  if (t.k === "ent" && t.tam < 4) return T.int;
  return t;
}
const rango = t => ({ 1: 1, 2: 2, 4: 3, 8: t.nombre.includes("long long") ? 5 : 4 })[t.tam];
export function comun(a, b) {
  if (a.k === "real" && b.k === "real") return a.tam >= b.tam ? a : b;
  if (a.k === "real") return a;
  if (b.k === "real") return b;
  a = promueve(a); b = promueve(b);
  if (a.sig === b.sig) return rango(a) >= rango(b) ? a : b;
  const u = a.sig ? b : a, s = a.sig ? a : b;
  if (rango(u) >= rango(s)) return u;
  if (s.tam > u.tam) return s;
  return T[("unsigned " + s.nombre)] || u;
}
