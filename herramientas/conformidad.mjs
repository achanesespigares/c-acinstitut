// conformidad.mjs · compara el intérprete del laboratorio con las trazas de verdad (GCC 15 + gdb).
//
//   node herramientas/conformidad.mjs [prefijo…]        (sin prefijo: todas las trazas)
//
// Para cada programa de datos/trazas, lo ejecuta con lab/c/interprete.mjs y compara paso a paso:
// la línea, la pila (funciones, líneas, marcos), cada variable visible (dirección, bytes, valor),
// lo que escribe, lo que devuelve cada función y cómo acaba. No compara los bytes de las variables
// antes de su declaración (son restos de la pila). Los mensajes del compilador (errores y avisos) tienen que
// ser los mismos, letra a letra.
// Un programa que usa algo que el intérprete no sabe hacer cuenta como «no soportado», no como fallo.
// Sale con 1 si algún programa soportado no coincide.

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const { prepara, ejecuta, compila, NoSoportado } = await import(join(raiz, "lab/c/interprete.mjs"));
await prepara(join(raiz, "lab/vendor/"));

const prefijos = process.argv.slice(2).filter(a => !a.startsWith("--"));
const detalle = process.argv.includes("--detalle");
const nombres = readdirSync(join(raiz, "datos/trazas")).filter(n => n.endsWith(".json"))
  .filter(n => !prefijos.length || prefijos.some(p => n.startsWith(p))).sort();

// Lo comparable de una variable: si el intérprete dice que (parte de) su memoria no se ha escrito
// todavía, en la de verdad hay restos y solo cuentan su nombre, su tipo, su dirección y las partes escritas
function variable(real, mia) {
  if (!mia) return [real, null];
  const { sinValor, ...m } = mia;
  if (!sinValor) return [real, m];
  // un puntero a función: el laboratorio no sabe su dirección, pero sí a qué función apunta
  const recorta = x => ({ nombre: x.nombre, tipo: x.tipo, dir: x.dir, ...(m.sinDireccion ? { funcion: x.funcion, apunta_a: x.apunta_a, zona: x.zona, seccion: x.seccion } : {}) });
  const partes = m.elementos ? "elementos" : m.campos ? "campos" : null;
  if (!partes || m[partes].every(e => e.sinValor)) return [recorta(real), recorta(m)];
  const els = m[partes].map((e, i) => variable(real[partes]?.[i], e));
  const extra = x => (partes === "campos" ? { nombre: x.nombre, desplazamiento: x.desplazamiento } : {});
  return [{ ...recorta(real), ...extra(real), [partes]: els.map(x => x[0]) }, { ...recorta(m), ...extra(m), [partes]: els.map(x => x[1]) }];
}

function normaliza(real, mio) {
  const r = [], m = [];
  for (const [x, y] of [[real, r], [mio, m]]) y.push({ linea: x.linea, escribe: x.escribe, vuelve: x.vuelve ?? null, nmarcos: x.pila.length,
    eventos: x.eventos || [], archivos: x.archivos || null, nbloques: (x.monton || []).length });
  // el montón: cada bloque; los bytes que el intérprete no sabe (??) no cuentan
  (real.monton || []).forEach((br, i) => {
    const bm = (mio.monton || [])[i];
    if (!bm) return;
    const { cabecera, ...b } = br;
    if (b.bytes && bm.bytes) b.bytes = [...b.bytes].map((c, j) => (bm.bytes[j] === "?" ? "?" : c)).join("");
    const els = (b.elementos || []).map((e, j) => variable(e, bm.elementos?.[j]));
    r.push({ ...b, ...(b.elementos ? { elementos: els.map(x => x[0]) } : {}) });
    m.push({ ...bm, ...(bm.elementos ? { elementos: els.map(x => x[1]).concat((bm.elementos || []).slice(els.length)) } : {}) });
  });
  real.pila.forEach((mr, i) => {
    const mm = mio.pila[i];
    if (!mm) return;
    const pares = mr.variables.map((v, j) => variable(v, mm.variables[j]));
    r.push({ funcion: mr.funcion, linea: mr.linea, marco: mr.marco, variables: pares.map(p => p[0]) });
    m.push({ funcion: mm.funcion, linea: mm.linea, marco: mm.marco, variables: pares.map(p => p[1]).concat(mm.variables.slice(mr.variables.length)) });
  });
  return [r, m];
}

function primeraDiferencia(a, b, ruta = "") {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null)
    return `${ruta}: gdb ${JSON.stringify(a)} · intérprete ${JSON.stringify(b)}`;
  const claves = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of claves) {
    const d = primeraDiferencia(a[k], b[k], ruta + "." + k);
    if (d) return d;
  }
  return null;
}

// lo que el enlazador cambia en cada compilación: el objeto temporal y el sitio dentro del código máquina
const sinAzar = m => (m || "").replace(/\/tmp\/cc\w{6}\.o/g, "/tmp/ccXXXXXX.o").replace(/\(\.text\+0x[0-9a-f…]+\)/g, "(.text+0x…)");

// la primera línea en que no coinciden los mensajes del compilador
function primeraLineaDistinta(a, b) {
  const x = a.split("\n"), y = b.split("\n");
  for (let i = 0; i < Math.max(x.length, y.length); i++)
    if (x[i] !== y[i]) return `línea ${i + 1}: gcc ${JSON.stringify(x[i] ?? null)} · intérprete ${JSON.stringify(y[i] ?? null)}`;
  return "";
}

function compara(real, mia) {
  if (real.compilacion.ok !== mia.compilacion.ok) return `compila: gdb ${real.compilacion.ok} · intérprete ${mia.compilacion.ok}`;
  if (sinAzar(real.compilacion.mensajes) !== sinAzar(mia.compilacion.mensajes)) return `mensajes de GCC: ${primeraLineaDistinta(sinAzar(real.compilacion.mensajes), sinAzar(mia.compilacion.mensajes))}`;
  if (!real.compilacion.ok) return null;
  const n = Math.min(real.pasos.length, mia.pasos.length);
  for (let i = 0; i < n; i++) {
    const [a, b] = normaliza(real.pasos[i], mia.pasos[i]);
    const d = primeraDiferencia(a, b, `paso ${i + 1}`);
    if (d) return d;
  }
  if (real.pasos.length !== mia.pasos.length) return `pasos: gdb ${real.pasos.length} · intérprete ${mia.pasos.length}`;
  const e = primeraDiferencia(
    { salida: real.ejecucion.salida, codigo: real.ejecucion.codigo_salida, senal: real.senal ?? null, cortado: !!real.cortado },
    { salida: mia.ejecucion.salida, codigo: mia.ejecucion.codigo_salida, senal: mia.senal ?? null, cortado: !!mia.cortado }, "final");
  return e;
}

// Diferencias que se conocen y se explican en el laboratorio (el intérprete avisa de ellas)
const conocidas = JSON.parse(readFileSync(join(raiz, "lab/diferencias-conocidas.json"), "utf8"));
const resumen = { coincide: [], falla: [], noSoportado: [], conocidas: [] };
for (const nombre of nombres) {
  const real = JSON.parse(readFileSync(join(raiz, "datos/trazas", nombre), "utf8"));
  const id = nombre.replace(/\.json$/, "");
  let mia;
  try {
    // con la misma entrada y los mismos archivos en la carpeta (los del primer paso)
    mia = ejecuta(real.codigo, { entrada: real.entrada, archivos: real.pasos?.[0]?.archivos });
  } catch (e) {
    if (e instanceof NoSoportado) { resumen.noSoportado.push(`${id}: ${e.message}${e.linea ? " (línea " + e.linea + ")" : ""}`); continue; }
    resumen.falla.push(`${id}: error del intérprete: ${e.stack.split("\n").slice(0, 3).join(" | ")}`);
    continue;
  }
  if (mia.noSoportado) { resumen.noSoportado.push(`${id}: ${mia.noSoportado.que} (línea ${mia.noSoportado.linea}, tras ${mia.pasos.length} pasos)`); continue; }
  const d = compara(real, mia);
  if (d && conocidas[id]) resumen.conocidas.push(`${id}: ${conocidas[id]} (${d})`);
  else if (d) resumen.falla.push(`${id}: ${d}`);
  else resumen.coincide.push(id);
}

// Los errores y avisos de GCC: los programas de lab/avisos/, hechos para provocarlos, y lo que dice GCC 15 de
// ellos (lab/avisos/NOMBRE.txt, que escribe herramientas/avisos.py). Tienen que ser iguales, letra a letra
const avisos = { total: 0, coincide: [], falla: [] };
if (!prefijos.length) for (const f of readdirSync(join(raiz, "lab/avisos")).filter(n => n.endsWith(".c")).sort()) {
  const id = f.replace(/\.c$/, "");
  avisos.total++;
  const gcc = readFileSync(join(raiz, "lab/avisos", id + ".txt"), "utf8");
  let mio;
  try { mio = compila(readFileSync(join(raiz, "lab/avisos", f), "utf8")).mensajes; }
  catch (e) { avisos.falla.push(`${id}: error del intérprete: ${e.message}`); continue; }
  if (gcc === mio) avisos.coincide.push(id);
  else avisos.falla.push(`${id}: ${primeraLineaDistinta(gcc, mio)}`);
}
// y las comprobaciones de los capítulos (comprobaciones/*.c): lo que dijo GCC al compilarlas está en su .txt,
// entre «$ gcc …» y lo siguiente
if (!prefijos.length) for (const f of readdirSync(join(raiz, "comprobaciones")).filter(n => n.endsWith(".c")).sort()) {
  const id = "comprobaciones/" + f.replace(/\.c$/, "");
  const txt = readFileSync(join(raiz, id + ".txt"), "utf8");
  const m = txt.match(/^\$ gcc -Wall -Wextra -g -O0 programa\.c -o programa\n([\s\S]*?)(?=^\$ |^\(código|^\(no compila|$(?![\s\S]))/m);
  if (!m) continue;
  avisos.total++;
  let mio;
  try { mio = compila(readFileSync(join(raiz, "comprobaciones", f), "utf8")).mensajes; }
  catch (e) { avisos.falla.push(`${id}: ${e instanceof NoSoportado ? "no soportado" : "error del intérprete"}: ${e.message}`); continue; }
  if (sinAzar(m[1]) === sinAzar(mio)) avisos.coincide.push(id);
  else avisos.falla.push(`${id}: ${primeraLineaDistinta(sinAzar(m[1]), sinAzar(mio))}`);
}

// y que cada error y aviso tenga su explicación en castellano en el laboratorio (lab/c/explica.mjs)
const { explica } = await import(join(raiz, "lab/c/explica.mjs"));
const sinExplicar = [];
if (!prefijos.length) {
  const textos = [...nombres.map(n => [n, JSON.parse(readFileSync(join(raiz, "datos/trazas", n), "utf8")).compilacion.mensajes]),
    ...readdirSync(join(raiz, "lab/avisos")).filter(n => n.endsWith(".txt")).map(n => ["lab/avisos/" + n, readFileSync(join(raiz, "lab/avisos", n), "utf8")]),
    ...readdirSync(join(raiz, "comprobaciones")).filter(n => n.endsWith(".txt")).map(n => ["comprobaciones/" + n, readFileSync(join(raiz, "comprobaciones", n), "utf8")])];
  for (const [n, t] of textos) for (const e of explica(t)) if (e.sinExplicar) sinExplicar.push(`${n}, línea ${e.linea}: ${e.flag || e.nivel}`);
  avisos.explicados = sinExplicar.length ? false : true;
}

const total = nombres.length;
console.log(`Conformidad con GCC 15 + gdb: ${resumen.coincide.length} de ${total} coinciden paso a paso, ` +
  `${resumen.noSoportado.length} no soportados, ${resumen.conocidas.length} con una diferencia conocida, ${resumen.falla.length} distintos.`);
if (resumen.conocidas.length) { console.log("\nDiferencias conocidas:"); for (const f of resumen.conocidas) console.log("  ~ " + f); }
if (resumen.falla.length) { console.log("\nDistintos:"); for (const f of resumen.falla) console.log("  ✗ " + f); }
if (detalle || resumen.noSoportado.length <= 40) { console.log("\nNo soportados:"); for (const f of resumen.noSoportado) console.log("  · " + f); }
if (detalle) { console.log("\nCoinciden:"); for (const f of resumen.coincide) console.log("  ✓ " + f); }
if (avisos.total) {
  console.log(`\nErrores y avisos de GCC (lab/avisos y comprobaciones): ${avisos.coincide.length} de ${avisos.total} programas con los mismos mensajes, letra a letra.`);
  for (const f of avisos.falla) console.log("  ✗ " + f);
}
if (sinExplicar.length) { console.log("\nSin explicación en castellano:"); for (const f of sinExplicar) console.log("  ✗ " + f); }
if (!prefijos.length) writeFileSync(join(raiz, "lab/conformidad.json"), JSON.stringify({ total, ...resumen, avisos }, null, 1) + "\n");
process.exit(resumen.falla.length || avisos.falla.length || sinExplicar.length ? 1 : 0);
