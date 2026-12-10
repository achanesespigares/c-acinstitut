// preproceso.mjs · un preprocesador pequeño: #include, #define (con y sin argumentos, con # y ##),
// #undef, #ifdef, #ifndef, #if 0/1, #else y #endif. Deja cada línea en su sitio: las directivas se
// cambian por líneas vacías, para que los números de línea sigan siendo los del programa.

export function preprocesa(texto, predefinidas = {}) {
  const lineas = texto.split("\n");
  const macros = new Map(Object.entries(predefinidas).map(([k, v]) => [k, { cuerpo: v }]));
  const incluidos = [];
  const errores = [];
  const pila = [];   // { activo, visto }
  const activo = () => pila.every(p => p.activo);
  const salida = [];
  for (let i = 0; i < lineas.length; i++) {
    let l = lineas[i];
    // una directiva que sigue en la línea siguiente (\ al final): se junta, y las líneas que ocupa quedan vacías
    let extra = 0;
    while (/^\s*#/.test(l) && l.endsWith("\\") && i + extra + 1 < lineas.length) {
      extra++;
      l = l.slice(0, -1) + " " + lineas[i + extra];
    }
    const m = l.match(/^\s*#\s*(\w+)\s*(.*)$/);
    if (!m) {
      salida.push(activo() ? expande(l, macros) : "");
      continue;
    }
    const [, dir, resto] = m;
    if (dir === "ifdef" || dir === "ifndef") {
      const def = macros.has(resto.trim());
      pila.push({ activo: dir === "ifdef" ? def : !def });
    } else if (dir === "if") {
      const v = evaluaIf(expande(resto.replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, n) => (macros.has(n) ? "1" : "0")), macros));
      pila.push({ activo: v });
    } else if (dir === "else") {
      const p = pila[pila.length - 1];
      if (p) p.activo = !p.activo;
    } else if (dir === "endif") {
      pila.pop();
    } else if (!activo()) {
      // directiva dentro de un trozo que no se compila
    } else if (dir === "include") {
      const h = resto.match(/[<"]([^>"]+)[>"]/);
      if (h) incluidos.push({ nombre: h[1], linea: i + 1 });
    } else if (dir === "define") {
      const d = resto.match(/^(\w+)(\(([^)]*)\))?\s*(.*)$/);
      if (d) macros.set(d[1], d[2] !== undefined
        ? { params: d[3].split(",").map(s => s.trim()).filter(Boolean), cuerpo: d[4], linea: i + 1 }
        : { cuerpo: d[4], linea: i + 1 });
    } else if (dir === "undef") {
      macros.delete(resto.trim());
    } else if (dir === "pragma" || dir === "error" || dir === "warning") {
      if (dir === "error") errores.push({ linea: i + 1, texto: "#error " + resto });
    }
    salida.push("");
    for (let k = 0; k < extra; k++) salida.push("");
    i += extra;
  }
  return { texto: salida.join("\n"), incluidos, macros, errores };
}

function evaluaIf(e) {
  e = e.trim();
  if (/^[\d\s()!&|<>=+\-*]+$/.test(e)) {
    try { return Boolean(Function("return (" + e + ")")()); } catch { return false; }
  }
  return false;
}

// Cambia las macros de una línea, sin tocar los textos entre comillas ni los comentarios
export function expande(linea, macros, profundidad = 0) {
  if (profundidad > 20 || macros.size === 0) return linea;
  let out = "", i = 0, cambio = false;
  while (i < linea.length) {
    const c = linea[i];
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < linea.length && linea[j] !== c) j += linea[j] === "\\" ? 2 : 1;
      out += linea.slice(i, j + 1); i = j + 1; continue;
    }
    if (c === "/" && linea[i + 1] === "/") { out += linea.slice(i); break; }
    if (/[A-Za-z_]/.test(c) && !/[\w]/.test(linea[i - 1] || "")) {
      let j = i;
      while (j < linea.length && /\w/.test(linea[j])) j++;
      const nombre = linea.slice(i, j), m = macros.get(nombre);
      if (!m) { out += nombre; i = j; continue; }
      if (!m.params) { out += m.cuerpo; i = j; cambio = true; continue; }
      // una macro con argumentos: hace falta un ( detrás
      let k = j;
      while (linea[k] === " ") k++;
      if (linea[k] !== "(") { out += nombre; i = j; continue; }
      const { args, fin } = argumentos(linea, k);
      let cuerpo = m.cuerpo;
      m.params.forEach((p, n) => {
        const a = (args[n] ?? "").trim();
        cuerpo = cuerpo.replace(new RegExp("\\b" + p + "\\s*##\\s*", "g"), a)
          .replace(new RegExp("\\s*##\\s*" + p + "\\b", "g"), a)
          .replace(new RegExp("(?<!#)#\\s*" + p + "\\b", "g"), JSON.stringify(a))
          .replace(new RegExp("(?<![\\w\"])" + p + "\\b", "g"), "\u0001" + n + "\u0002");
      });
      cuerpo = cuerpo.replace(/\u0001(\d+)\u0002/g, (_, n) => expande((args[n] ?? "").trim(), macros, profundidad + 1));
      out += cuerpo; i = fin + 1; cambio = true; continue;
    }
    out += c; i++;
  }
  return cambio ? expande(out, macros, profundidad + 1) : out;
}

function argumentos(linea, k) {
  const args = []; let nivel = 0, actual = "", i = k + 1;
  for (; i < linea.length; i++) {
    const c = linea[i];
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < linea.length && linea[j] !== c) j += linea[j] === "\\" ? 2 : 1;
      actual += linea.slice(i, j + 1); i = j; continue;
    }
    if (c === "(") nivel++;
    if (c === ")") { if (nivel === 0) break; nivel--; }
    if (c === "," && nivel === 0) { args.push(actual); actual = ""; continue; }
    actual += c;
  }
  args.push(actual);
  return { args, fin: i };
}
