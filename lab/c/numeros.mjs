// numeros.mjs · los números como los escribe C (printf de glibc) y como los describe el libro (repr de Python).
// Todo se calcula con el valor exacto del double, con BigInt: así el redondeo es el de glibc (al par en los empates).

// ── el valor exacto de un double, en decimal ─────────────────────────────────────────────────────────
const vista = new DataView(new ArrayBuffer(8));

function partes(x) {
  vista.setFloat64(0, x, true);
  const alto = vista.getUint32(4, true), bajo = vista.getUint32(0, true);
  const signo = alto >>> 31, exp = (alto >>> 20) & 0x7ff;
  let mant = (BigInt(alto & 0xfffff) << 32n) | BigInt(bajo);
  if (exp === 0) return { signo, mant, e2: -1074 };
  return { signo, mant: mant | (1n << 52n), e2: exp - 1075 };
}

// Cifras exactas de |x| = enteras + "." + decimales (sin ceros sobrantes a la derecha)
export function exactoPartes(x) {
  const { mant, e2 } = partes(Math.abs(x));
  if (e2 >= 0) return { ent: (mant << BigInt(e2)).toString(), dec: "" };
  const k = -e2;
  const s = (mant * 5n ** BigInt(k)).toString().padStart(k + 1, "0");
  return { ent: s.slice(0, s.length - k), dec: s.slice(s.length - k).replace(/0+$/, "") };
}

// Como format(decimal.Decimal(x), "f") de Python
export function exacto(x) {
  const { ent, dec } = exactoPartes(x);
  return (x < 0 || Object.is(x, -0) ? "-" : "") + ent + (dec ? "." + dec : "");
}

// ── repr de Python (el «valor» de un real en las trazas) ─────────────────────────────────────────────
export function reprPython(x) {
  if (Number.isNaN(x)) return "nan";
  if (!Number.isFinite(x)) return x > 0 ? "inf" : "-inf";
  if (x === 0) return Object.is(x, -0) ? "-0.0" : "0.0";
  // las cifras más cortas que vuelven a dar el mismo double: las de JavaScript
  let [m, e] = Math.abs(x).toExponential().split("e");
  const cifras = m.replace(".", ""), exp = Number(e);
  const signo = x < 0 ? "-" : "";
  if (exp < -4 || exp >= 16) {
    const mm = cifras.length > 1 ? cifras[0] + "." + cifras.slice(1) : cifras;
    return signo + mm + "e" + (exp < 0 ? "-" : "+") + String(Math.abs(exp)).padStart(2, "0");
  }
  if (exp < 0) return signo + "0." + "0".repeat(-exp - 1) + cifras;
  if (cifras.length <= exp + 1) return signo + cifras + "0".repeat(exp + 1 - cifras.length) + ".0";
  return signo + cifras.slice(0, exp + 1) + "." + cifras.slice(exp + 1);
}

// El float más corto: como corto() de rastro_gdb.py
export function reprFloat(x) {
  if (!Number.isFinite(x)) return reprPython(x);
  for (let c = 1; c < 18; c++) {
    const t = formatea(x, "g", c, {});
    if (Math.fround(Number(t)) === x) return reprPython(Number(t));
  }
  return reprPython(x);
}

// ── redondeo decimal al par, sobre las cifras exactas ───────────────────────────────────────────────
// cifras: string de dígitos (sin punto); se queda con las n primeras, redondeando el resto al par.
function redondea(cifras, n) {
  if (n >= cifras.length) return { c: cifras + "0".repeat(n - cifras.length), lleva: false };
  if (n < 0) return { c: "", lleva: false };
  const quedan = cifras.slice(0, n), sig = cifras[n], resto = cifras.slice(n + 1);
  let sube = false;
  if (sig > "5") sube = true;
  else if (sig === "5") {
    if (/[1-9]/.test(resto)) sube = true;
    else sube = n > 0 ? Number(quedan[n - 1]) % 2 === 1 : false;   // empate: al par
  }
  if (!sube) return { c: quedan, lleva: false };
  // sumar 1 a quedan
  const d = quedan.split("");
  let i = d.length - 1;
  while (i >= 0 && d[i] === "9") { d[i] = "0"; i--; }
  if (i < 0) return { c: "1" + d.join(""), lleva: true };
  d[i] = String(Number(d[i]) + 1);
  return { c: d.join(""), lleva: false };
}

// %f con p decimales: entero y decimales
function fijo(x, p) {
  const { ent, dec } = exactoPartes(x);
  const todo = ent + dec.padEnd(p + 1, "0");
  const r = redondea(todo, ent.length + p);
  let c = r.c;
  const e = c.slice(0, c.length - p).replace(/^0+(?=\d)/, "") || "0";
  return { ent: e, dec: c.slice(c.length - p) };
}

// %e con p decimales: mantisa y exponente
function cientifico(x, p) {
  if (x === 0) return { m: "0" + (p > 0 ? "." + "0".repeat(p) : ""), e: 0, cif: "0".repeat(p + 1) };
  const { ent, dec } = exactoPartes(x);
  let cifras, exp;
  if (ent !== "0") { cifras = ent + dec; exp = ent.length - 1; }
  else { const k = dec.search(/[1-9]/); cifras = dec.slice(k); exp = -(k + 1); }
  const r = redondea(cifras, p + 1);
  let c = r.c;
  if (r.lleva) { exp += 1; c = c.slice(0, p + 1); }
  return { m: c[0] + (p > 0 ? "." + c.slice(1) : ""), e: exp, cif: c };
}

// Formatea un double con una conversión de printf (f, e, g, a no)
export function formatea(x, conv, prec, banderas) {
  const mayus = conv === conv.toUpperCase();
  const c = conv.toLowerCase();
  if (!Number.isFinite(x)) {
    const t = Number.isNaN(x) ? "nan" : "inf";
    return mayus ? t.toUpperCase() : t;
  }
  const ax = Math.abs(x);
  if (c === "f") {
    const p = prec ?? 6;
    const { ent, dec } = fijo(ax, p);
    return ent + (p > 0 || banderas.almohadilla ? "." : "") + dec;
  }
  if (c === "e") {
    const p = prec ?? 6;
    const { m, e } = cientifico(ax, p);
    const s = m + (p === 0 && banderas.almohadilla ? "." : "") + "e" + (e < 0 ? "-" : "+") + String(Math.abs(e)).padStart(2, "0");
    return mayus ? s.toUpperCase() : s;
  }
  if (c === "g") {
    let P = prec ?? 6;
    if (P === 0) P = 1;
    const { e } = cientifico(ax, P - 1);
    let s;
    if (P > e && e >= -4) {
      const { ent, dec } = fijo(ax, P - 1 - e);
      s = ent + (dec.length ? "." + dec : "");
      if (!banderas.almohadilla && s.includes(".")) s = s.replace(/\.?0+$/, "");
    } else {
      const r = cientifico(ax, P - 1);
      let m = r.m;
      if (!banderas.almohadilla && m.includes(".")) m = m.replace(/\.?0+$/, "");
      s = m + "e" + (r.e < 0 ? "-" : "+") + String(Math.abs(r.e)).padStart(2, "0");
    }
    return mayus ? s.toUpperCase() : s;
  }
  throw new Error("formato " + conv);
}
