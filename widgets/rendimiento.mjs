// rendimiento.mjs · un programa medido de verdad y contado por Cachegrind (AC Institut · anywidget)
// Enseña el programa y, para cada ejecución (con unas opciones u otras: -O2, -DN=…), cuántas
// instrucciones ha ejecutado cada línea y cuántas veces ha fallado en la caché L1 de datos (y, si se
// pide, en la última), según Cachegrind con una caché fija; y lo que ha tardado de verdad cada trozo,
// medido por el propio programa (las líneas «~» de su salida).
// Todo sale de datos/rendimiento/NOMBRE.json, que escribe herramientas/medir.py: el visualizador no
// calcula nada, solo lo cuenta.
const ESTILOS = `
.rd{ --acento:#7A1F36; --suave:#F6F0EE; --oscuro:#5A1628; --banda:#6B6B6B; --filete:#9A9A9A; --fila:#D4D4D4;
  --fondo:#F4F4F4; --sub:#333; --tinta:#111; --ocre:#7A5A1F; --ocresuave:#F3E6C8; --verde:#2D5A48;
  --titulo:"Montserrat","Helvetica Neue",Arial,sans-serif; --texto:"Arimo","Liberation Sans",Arial,sans-serif;
  --mono:"IBM Plex Mono",ui-monospace,Menlo,monospace;
  font:400 15px/1.55 var(--texto); color:var(--tinta); background:#fff; display:flex; flex-direction:column; gap:16px;
  padding:16px; border:1px solid var(--fila); border-radius:10px; margin:1.25rem 0; }
.rd *{ box-sizing:border-box; min-width:0; }
.rd p{ margin:0; }
.rd-cab{ display:flex; justify-content:space-between; align-items:baseline; gap:10px; flex-wrap:wrap; }
.rd-tit{ font:700 18px/1.2 var(--titulo); }
.rd-etq{ font:600 10.5px/1 var(--titulo); letter-spacing:.1em; text-transform:uppercase; color:var(--acento);
  border:1.5px solid var(--acento); border-radius:6px; padding:5px 8px; }
.rd-idea{ border-left:4px solid var(--acento); padding:2px 0 2px 12px; color:var(--sub); }
.rd-caja{ border:2px solid var(--tinta); background:#fff; }
.rd-barra{ background:var(--acento); color:#fff; padding:6px 12px; font:600 10.5px/1.2 var(--titulo); letter-spacing:.12em;
  text-transform:uppercase; display:flex; justify-content:space-between; gap:2px 8px; flex-wrap:wrap; }
.rd-barra.negro{ background:var(--tinta); }
pre.rd-codigo{ margin:0; font:400 14px/1.85 var(--mono); overflow-x:auto; background:var(--fondo); padding:6px 0; border:0; }
.rd .ln{ display:flex; align-items:center; white-space:pre; padding-right:12px; border-left:4px solid transparent; min-width:max-content; }
.rd .ln .cu{ width:6.2ch; flex:none; text-align:right; font-size:12px; color:var(--banda); margin-right:4px; }
.rd .ln .fa{ width:6.2ch; flex:none; text-align:right; font-size:12px; margin-right:4px; padding-right:3px; border-radius:2px; }
.rd .ln.cab{ border-bottom:1px solid var(--fila); }
.rd .ln.cab .cu, .rd .ln.cab .fa{ font-weight:600; color:var(--acento); }
.rd .ln .no{ width:2.4ch; flex:none; text-align:right; color:var(--filete); margin-right:12px; }
.rd .ln.caliente{ border-left-color:var(--acento); }
.rd .kw{ color:var(--acento); font-weight:600; } .rd .ty{ color:var(--oscuro); } .rd .str{ color:#4A5A2A; }
.rd .num{ color:#1E4A6B; } .rd .com{ color:var(--filete); font-style:italic; } .rd .pp{ color:#7A5A1F; }
.rd-pie{ padding:6px 12px; font:400 13px/1.5 var(--texto); color:var(--sub); border-top:1px solid var(--fila); }
.rd-narr{ background:var(--suave); border-left:4px solid var(--acento); padding:10px 14px; min-height:3.2em; }
.rd-narr code, .rd code{ font:400 13px/1.4 var(--mono); background:#fff; padding:1px 4px; border-radius:3px; }
.rd-narr code{ white-space:pre-wrap; }
.rd-pestanas{ display:flex; gap:8px; flex-wrap:wrap; }
.rd-pestanas button{ font:600 14px/1 var(--titulo); min-height:40px; padding:0 14px; border:2px solid var(--tinta); background:#fff; color:var(--tinta); border-radius:6px; cursor:pointer; }
.rd-pestanas button[aria-selected="true"]{ background:var(--acento); border-color:var(--acento); color:#fff; }
.rd-pestanas button:focus-visible{ outline:3px solid var(--acento); outline-offset:2px; }
pre.rd-term{ margin:0; padding:10px 12px; font:400 12.5px/1.45 var(--mono); background:#1B1B1B; color:#EDEDED; overflow:auto;
  max-height:30em; white-space:pre; }
pre.rd-term .prompt{ color:#9A9A9A; } pre.rd-term .avi{ color:#F2D38A; } pre.rd-term .medida{ color:#F2D38A; }
pre.rd-term .fin{ color:#9A9A9A; font-style:italic; } pre.rd-term .cg{ color:#8EC3FF; }
`;

const PLANTILLA = `
<div class="rd-cab"><p class="rd-tit"></p><span class="rd-etq"></span></div>
<p class="rd-idea"></p>
<div class="rd-pestanas" role="tablist"></div>
<div class="rd-caja"><div class="rd-barra"><span>Programa</span><span>lo que cuenta Cachegrind</span></div><pre class="rd-codigo"></pre><p class="rd-pie"></p></div>
<p class="rd-narr" aria-live="polite"></p>
<div class="rd-caja"><div class="rd-barra negro"><span>Terminal</span><span class="quien"></span></div><pre class="rd-term"></pre></div>
`;

const PALABRAS = new Set(("auto break case const constexpr continue default do else enum extern for goto if inline register restrict " +
  "return sizeof static static_assert struct switch typedef typeof union volatile while alignas alignof nullptr true false").split(" "));
const TIPOS = new Set("int char short long float double void bool signed unsigned size_t FILE".split(" "));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const cod = s => "<code>" + esc(s) + "</code>";
const lista = xs => xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + " y " + xs[xs.length - 1];
const sinColor = s => s.replace(/\x1b\[[0-9;]*m/g, "");
const veces = n => n === 1 ? "1 vez" : n + " veces";

function colorea(linea) {
  if (/^\s*#/.test(linea)) return '<span class="pp">' + esc(linea) + "</span>";
  const re = /(\/\/.*$|\/\*.*?\*\/)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b\d+(?:\.\d+)?(?:[eE][-+]?\d+)?[uUlLfF]*\b)|([A-Za-z_]\w*)/g;
  let out = "", ult = 0, m;
  while ((m = re.exec(linea))) {
    out += esc(linea.slice(ult, m.index));
    const t = m[0];
    const c = m[1] ? "com" : m[2] ? "str" : m[3] ? "num" : PALABRAS.has(t) ? "kw" : TIPOS.has(t) ? "ty" : "";
    out += c ? '<span class="' + c + '">' + esc(t) + "</span>" : esc(t);
    ult = m.index + t.length;
  }
  return out + esc(linea.slice(ult));
}

// los números grandes, como en el texto: 4 194 304 (con espacios que no se parten)
const miles = n => n < 10000 ? String(n) : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
// y en las columnas, cortos: 4,19 M, 65,5 k
function corto(n) {
  if (!n) return "";
  if (n < 1000) return String(n);
  const [d, u] = n < 1e6 ? [1e3, "\u00a0k"] : [1e6, "\u00a0M"];
  const x = n / d;
  return (x < 10 ? x.toFixed(2) : x < 100 ? x.toFixed(1) : x.toFixed(0)).replace(".", ",") + u;
}
const ms = x => x.replace(".", ",") + "\u00a0ms";

function render({ model, el }) {
  const C = model.get("config") || {};
  const archivo = model.get("archivo");
  if (!archivo) { el.textContent = "Faltan las medidas: ejecuta herramientas/medir.py sobre este programa."; return; }
  el.innerHTML = '<p style="font:500 13px/1.4 sans-serif;color:#6B6B6B;margin:0;padding:12px 0">Cargando el visualizador…</p>';
  return fetch(new URL("../" + archivo, import.meta.url))
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(t => { el.innerHTML = ""; dibuja(el, C, t); })
    .catch(() => { el.textContent = "No se ha podido cargar el visualizador (" + archivo + ")."; });
}

function dibuja(el, C, D) {
  el.innerHTML = "<style>" + ESTILOS + '</style><div class="rd">' + PLANTILLA + "</div>";
  const q = s => el.querySelector(s);
  const lineas = D.codigo.replace(/\n$/, "").split("\n");
  const E = D.ejecuciones;
  q(".rd-tit").textContent = C.titulo || "";
  q(".rd-etq").textContent = C.etiqueta || "";
  q(".rd-idea").textContent = C.idea || "";
  if (!C.idea) q(".rd-idea").style.display = "none";
  if (E.length < 2) q(".rd-pestanas").style.display = "none";
  const notas = C.notas || {};
  const ultima = !!C.ultima;
  let k = 0;

  // las cuentas de una línea: instrucciones, accesos a datos, fallos en la L1 y en la última
  const de = (cg, n) => {
    const f = cg.lineas[n];
    return f ? { ir: f[0], acc: f[1] + f[2], l1: f[3] + f[4], ll: f[5] + f[6] } : null;
  };
  const codigo = n => cod(lineas[n - 1].trim());

  function narra(e) {
    const cg = e.cachegrind, T = cg.total, partes = [];
    const l1 = T.D1mr + T.D1mw, ll = T.DLmr + T.DLmw;
    const ns = Object.keys(cg.lineas).map(Number);
    // con config.todo, también lo que cuenta Cachegrind en todo el programa, con la biblioteca de C (capítulo 27)
    const resumen = campo => { const m = cg.resumen.join("\n").match(new RegExp("^" + campo + ":\\s+([\\d,]+)", "m")); return m ? +m[1].replace(/,/g, "") : null; };
    const todo = () => {
      const ir = resumen("I refs"), f = resumen("D1  misses");
      if (C.todo && ir !== null) partes.push("En todo el programa, con la biblioteca de C, son " + miles(ir) + " instrucciones" +
        (f !== null ? " y " + miles(f) + (f === 1 ? " fallo" : " fallos") + " en la L1" : "") + " (el resumen de Cachegrind, abajo).");
    };
    if (!ns.length) {
      partes.push("Las líneas de este programa no ejecutan ninguna instrucción.");
      todo();
      const medidas0 = [...e.salida.matchAll(/^~ (.+?): ([\d.]+) ms$/gm)];
      if (medidas0.length) partes.push("Medido de verdad, sin Cachegrind, en el ordenador que ha hecho el libro: " +
        lista(medidas0.map(m => cod(m[1]) + ": " + ms(m[2]))) + ".");
      if (notas[k + 1]) partes.push(notas[k + 1]);
      return partes.join(" ");
    }
    partes.push("En las líneas de este programa, Cachegrind cuenta " + miles(T.Ir) + " instrucciones, " + miles(T.Dr + T.Dw) +
      " accesos a datos y " + miles(l1) + (l1 === 1 ? " fallo" : " fallos") + " en la caché L1 de datos" +
      (ultima ? ", y " + miles(ll) + " en la última" : "") + ".");
    todo();
    const caro = ns.reduce((a, n) => (de(cg, n).ir > de(cg, a).ir ? n : a), ns[0]);
    const p = Math.round(100 * de(cg, caro).ir / T.Ir);
    if (p >= 30 && (!C.lineas || C.lineas.includes(caro))) partes.push("La línea " + caro + " (" + codigo(caro) + ") se lleva el " + p + " % de las instrucciones.");
    // las líneas que interesan: las que dice la config o, si no dice ninguna, las que más fallan
    const fallan = C.lineas ? C.lineas.filter(n => de(cg, n)) :
      ns.filter(n => de(cg, n).l1 >= 100 && de(cg, n).l1 >= 0.05 * l1).sort((a, b) => de(cg, b).l1 - de(cg, a).l1).slice(0, 3);
    for (const n of fallan.sort((a, b) => a - b)) {
      const d = de(cg, n);
      partes.push("La línea " + n + " (" + codigo(n) + ") hace " + miles(d.acc) + " accesos a datos y " +
        (d.l1 === 0 ? "no falla ninguna vez en la L1" : "falla " + veces(d.l1).replace(/^(\d+)/, m => miles(+m)) + " en la L1" +
          (ultima ? (d.ll === 0 ? ", ninguna en la última" : " y " + miles(d.ll) + " en la última") : "")) + ".");
    }
    if (!fallan.length) partes.push("Ninguna línea falla apenas en la caché: todo lo que usa cabe en ella.");
    const medidas = [...e.salida.matchAll(/^~ (.+?): ([\d.]+) ms$/gm)];
    if (medidas.length) partes.push("Medido de verdad, sin Cachegrind, en el ordenador que ha hecho el libro: " +
      lista(medidas.map(m => cod(m[1]) + ": " + ms(m[2]))) + ".");
    if (notas[k + 1]) partes.push(notas[k + 1]);
    return partes.join(" ");
  }

  function pinta() {
    const e = E[k], cg = e.cachegrind;
    el.querySelectorAll(".rd-pestanas button").forEach((b, j) => b.setAttribute("aria-selected", j === k ? "true" : "false"));
    const ns = Object.keys(cg.lineas).map(Number);
    const maxIr = Math.max(...ns.map(n => de(cg, n).ir)), maxL1 = Math.max(1, ...ns.map(n => de(cg, n).l1));
    const celda = (v, max) => {
      if (!v) return '<span class="fa"></span>';
      const a = 0.1 + 0.6 * v / max;
      return '<span class="fa" style="background:rgba(122,31,54,' + a.toFixed(2) + ");color:" + (a > 0.4 ? "#fff" : "var(--tinta)") + '">' + corto(v) + "</span>";
    };
    const cab = '<span class="ln cab"><span class="cu">instr.</span><span class="fa">L1</span>' +
      (ultima ? '<span class="fa">últ.</span>' : "") + '<span class="no"></span><span></span></span>';
    q(".rd-codigo").innerHTML = cab + lineas.map((l, j) => {
      const n = j + 1, d = de(cg, n);
      const cl = d && (d.ir >= 0.1 * maxIr || d.l1 >= 0.1 * maxL1) ? " caliente" : "";
      return '<span class="ln' + cl + '"><span class="cu">' + (d ? corto(d.ir) : "") + "</span>" + celda(d && d.l1, maxL1) +
        (ultima ? celda(d && d.ll, maxL1) : "") + '<span class="no">' + n + "</span><span>" + (colorea(l) || " ") + "</span></span>";
    }).join("");
    q(".rd-pie").innerHTML = "A la izquierda de cada línea, lo que cuenta Cachegrind: <b>instr.</b>, las instrucciones que ha ejecutado; " +
      "<b>L1</b>, los fallos en la caché L1 de datos, las veces que un dato no estaba en ella" + (ultima ? "; <b>últ.</b>, las que tampoco estaba en la última caché" : "") +
      ". Cuantos más fallos, más oscuro. La caché es simulada: L1 de datos de 32 KiB, última de 8 MiB, líneas de 64 bytes.";
    q(".quien").textContent = e.nombre;
    q(".rd-narr").innerHTML = narra(e);
    const salida = e.salida.replace(/\n$/, "").split("\n").map(l => /^~ /.test(l) ? '<span class="medida">' + esc(l) + "</span>" : esc(l)).join("\n");
    q(".rd-term").innerHTML = '<span class="prompt">$ </span>' + esc(e.compilacion.orden) + "\n" +
      (e.compilacion.mensajes ? '<span class="avi">' + esc(e.compilacion.mensajes.replace(/\n$/, "")) + "</span>\n" : "") +
      '<span class="prompt">$ </span>' + esc(e.orden) + "\n" + salida + "\n" +
      '<span class="fin">(' + (e.senal ? "señal " + e.senal : "código de salida " + e.codigo_salida) + ")</span>\n" +
      '<span class="prompt">$ </span>' + esc(cg.orden) + "\n" + '<span class="cg">' + esc(cg.resumen.join("\n")) + "</span>";
    q(".rd-term").scrollTop = 0;
  }
  q(".rd-pestanas").innerHTML = E.map((e, j) => '<button role="tab" data-k="' + j + '">' + esc(e.nombre) + "</button>").join("");
  q(".rd-pestanas").onclick = ev => { const b = ev.target.closest("button[data-k]"); if (b) { k = Number(b.dataset.k); pinta(); } };
  pinta();
}

export default { render };
