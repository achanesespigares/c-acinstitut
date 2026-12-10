// ensamblador.mjs · el código máquina de un programa de C, con -O0 y con -O2 (AC Institut · anywidget)
// Enseña el programa y, para cada línea, las instrucciones que GCC ha hecho con ella: sin optimizar
// (-O0) y optimizando (-O2). Se elige una línea (con los botones o tocándola) y se iluminan sus
// instrucciones en las dos versiones.
// Todo sale de datos/ensamblador/NOMBRE.json, que escribe herramientas/ensamblar.py con GCC y
// objdump: el visualizador no calcula nada, solo lo cuenta.
const ESTILOS = `
.as{ --acento:#7A1F36; --suave:#F6F0EE; --oscuro:#5A1628; --banda:#6B6B6B; --filete:#9A9A9A; --fila:#D4D4D4;
  --fondo:#F4F4F4; --sub:#333; --tinta:#111; --copia:#1E4A6B; --copiasuave:#E8EFF5;
  --titulo:"Montserrat","Helvetica Neue",Arial,sans-serif; --texto:"Arimo","Liberation Sans",Arial,sans-serif;
  --mono:"IBM Plex Mono",ui-monospace,Menlo,monospace;
  font:400 15px/1.55 var(--texto); color:var(--tinta); background:#fff; display:flex; flex-direction:column; gap:16px;
  padding:16px; border:1px solid var(--fila); border-radius:10px; margin:1.25rem 0; }
.as *{ box-sizing:border-box; min-width:0; }
.as p{ margin:0; }
.as-cab{ display:flex; justify-content:space-between; align-items:baseline; gap:10px; flex-wrap:wrap; }
.as-tit{ font:700 18px/1.2 var(--titulo); }
.as-etq{ font:600 10.5px/1 var(--titulo); letter-spacing:.1em; text-transform:uppercase; color:var(--acento);
  border:1.5px solid var(--acento); border-radius:6px; padding:5px 8px; }
.as-idea{ border-left:4px solid var(--acento); padding:2px 0 2px 12px; color:var(--sub); }
.as-caja{ border:2px solid var(--tinta); background:#fff; }
.as-barra{ background:var(--acento); color:#fff; padding:6px 12px; font:600 10.5px/1.2 var(--titulo); letter-spacing:.12em;
  text-transform:uppercase; display:flex; justify-content:space-between; gap:2px 8px; flex-wrap:wrap; }
.as-barra.negro{ background:var(--tinta); }
pre.as-codigo{ margin:0; font:400 14px/1.85 var(--mono); overflow-x:auto; background:var(--fondo); padding:6px 0; border:0; }
.as .ln{ display:flex; align-items:center; white-space:pre; padding-right:12px; border-left:4px solid transparent; min-width:max-content; cursor:pointer; }
.as .ln.cab{ cursor:default; color:var(--banda); font:600 10.5px/1.6 var(--titulo); letter-spacing:.06em; }
.as .ln .no{ width:2.4ch; flex:none; text-align:right; color:var(--filete); margin-right:8px; }
.as .ln .n0, .as .ln .n2{ width:3.6ch; flex:none; text-align:right; font-size:12px; color:var(--banda); }
.as .ln .n2{ margin-right:12px; color:var(--acento); font-weight:600; }
.as .ln .n0.cero, .as .ln .n2.cero{ color:var(--fila); font-weight:400; }
.as .ln.activa{ border-left-color:var(--acento); background:#F2DDE2; }
.as .kw{ color:var(--acento); font-weight:600; } .as .ty{ color:var(--oscuro); } .as .str{ color:#4A5A2A; }
.as .num{ color:#1E4A6B; } .as .com{ color:var(--filete); font-style:italic; } .as .pp{ color:#7A5A1F; }
.as-asm{ padding:8px 0; font:400 12.5px/1.6 var(--mono); overflow-x:auto; }
.as-fn{ font:600 12.5px/1.8 var(--mono); color:var(--banda); padding:4px 12px 0; }
.as-in{ display:flex; gap:10px; white-space:pre; padding:0 12px; border-left:4px solid transparent; min-width:max-content; cursor:pointer; }
.as-in .d{ color:var(--filete); width:4ch; flex:none; text-align:right; }
.as-in .l{ color:var(--filete); width:3ch; flex:none; text-align:right; }
.as-in .de{ color:var(--copia); font-family:var(--texto); font-size:12px; }
.as-in.relleno{ color:var(--filete); font-style:italic; }
.as-in.sel{ background:#F2DDE2; border-left-color:var(--acento); }
.as-in.copia{ background:var(--copiasuave); border-left-color:var(--copia); }
.as-asm.elegida .as-in:not(.sel):not(.copia){ opacity:.45; }
.as-narr{ background:var(--suave); border-left:4px solid var(--acento); padding:10px 14px; min-height:3.2em; }
.as-narr code, .as code{ font:400 13px/1.4 var(--mono); background:#fff; padding:1px 4px; border-radius:3px; }
pre.as-term{ margin:0; padding:10px 12px; font:400 13px/1.4 var(--mono); background:#1B1B1B; color:#EDEDED; overflow-x:auto; white-space:pre; }
pre.as-term .prompt{ color:#9A9A9A; } pre.as-term .avi{ color:#F2D38A; }
.as-mandos{ display:flex; gap:8px; flex-wrap:wrap; align-items:center; }
.as-mandos button{ font:600 14px/1 var(--titulo); min-height:40px; padding:0 14px; border:2px solid var(--tinta); background:#fff; color:var(--tinta); border-radius:6px; cursor:pointer; }
.as-mandos button.pri{ background:var(--acento); border-color:var(--acento); color:#fff; }
.as-mandos button:disabled{ opacity:.4; cursor:default; }
.as-mandos button:focus-visible{ outline:3px solid var(--acento); outline-offset:2px; }
.as-cuenta{ margin-left:auto; font:500 13px/1 var(--mono); color:var(--banda); }
`;

const PLANTILLA = `
<div class="as-cab"><p class="as-tit"></p><span class="as-etq"></span></div>
<p class="as-idea"></p>
<div class="as-caja"><div class="as-barra"><span>Programa</span><span>instrucciones por línea</span></div><pre class="as-codigo"></pre></div>
<p class="as-narr" aria-live="polite"></p>
<div class="as-mandos"><button class="atras" aria-label="Línea anterior">◀</button><button class="pri sig">Línea ▶</button>
  <button class="todo">Todo</button><span class="as-cuenta"></span></div>
<div class="as-caja"><div class="as-barra negro"><span>Con -O0</span><span class="t0"></span></div><div class="as-asm a0"></div></div>
<div class="as-caja"><div class="as-barra"><span>Con -O2</span><span class="t2"></span></div><div class="as-asm a2"></div></div>
<div class="as-caja"><div class="as-barra negro"><span>Terminal</span><span>GCC y el programa</span></div><pre class="as-term"></pre></div>
`;

const PALABRAS = new Set(("auto break case const constexpr continue default do else enum extern for goto if inline register restrict " +
  "return sizeof static static_assert struct switch typedef typeof union volatile while alignas alignof nullptr true false").split(" "));
const TIPOS = new Set("int char short long float double void bool signed unsigned size_t FILE".split(" "));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const cod = s => "<code>" + esc(s) + "</code>";
const lista = xs => xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + " y " + xs[xs.length - 1];
const relleno = i => /^(nop|xchg %ax,%ax|data16|cs nop)/.test(i.texto);
const instr = n => n === 1 ? "1 instrucción" : n + " instrucciones";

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

function render({ model, el }) {
  const C = model.get("config") || {};
  const archivo = model.get("archivo");
  if (!archivo) { el.textContent = "Falta el código máquina: ejecuta herramientas/ensamblar.py sobre este programa."; return; }
  el.innerHTML = '<p style="font:500 13px/1.4 sans-serif;color:#6B6B6B;margin:0;padding:12px 0">Cargando el visualizador…</p>';
  return fetch(new URL("../" + archivo, import.meta.url))
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(t => { el.innerHTML = ""; dibuja(el, C, t); })
    .catch(() => { el.textContent = "No se ha podido cargar el visualizador (" + archivo + ")."; });
}

function dibuja(el, C, D) {
  el.innerHTML = "<style>" + ESTILOS + '</style><div class="as">' + PLANTILLA + "</div>";
  const q = s => el.querySelector(s);
  const lineas = D.codigo.replace(/\n$/, "").split("\n");
  q(".as-tit").textContent = C.titulo || "";
  q(".as-etq").textContent = C.etiqueta || "";
  q(".as-idea").textContent = C.idea || "";
  if (!C.idea) q(".as-idea").style.display = "none";
  const notas = C.notas || {};

  // cada instrucción es de la línea de programa.c de la que sale; si sale de otro archivo (printf, de
  // la biblioteca), de la línea donde se copió
  const deLinea = i => i.linea !== undefined ? i.linea : i.en;
  const todas = n => D[n].funciones.flatMap(f => f.instrucciones.map(i => ({ ...i, funcion: f.nombre })));
  const propias = (n, L) => todas(n).filter(i => deLinea(i) === L && !relleno(i));
  const copiadas = (n, L) => todas(n).filter(i => i.en === L && deLinea(i) !== L && !relleno(i));
  const total = n => todas(n).filter(i => !relleno(i)).length;
  const conInstr = lineas.map((_, k) => k + 1).filter(L => propias("O0", L).length || propias("O2", L).length || copiadas("O2", L).length);
  let k = -1;   // la línea elegida, en conInstr (-1: ninguna)

  q(".t0").textContent = instr(total("O0"));
  q(".t2").textContent = instr(total("O2"));
  q(".as-term").innerHTML = ["O0", "O2"].map(n => '<span class="prompt">$ </span>' + esc(D[n].orden) + "\n" +
    (D[n].mensajes ? '<span class="avi">' + esc(D[n].mensajes) + "</span>" : "") +
    '<span class="prompt">$ </span>./programa\n' + esc(D.ejecucion.salida)).join("");

  function pintaCodigo(L) {
    const cab = '<span class="ln cab"><span class="no"></span><span class="n0">O0</span><span class="n2">O2</span><span></span></span>';
    q(".as-codigo").innerHTML = cab + lineas.map((l, j) => {
      const n = j + 1, a = propias("O0", n).length, b = propias("O2", n).length + copiadas("O2", n).length;
      return '<span class="ln' + (n === L ? " activa" : "") + '" data-l="' + n + '"><span class="no">' + n + '</span><span class="n0' + (a ? "" : " cero") + '">' + (a || "·") +
        '</span><span class="n2' + (b ? "" : " cero") + '">' + (b || "·") + "</span><span>" + (colorea(l) || " ") + "</span></span>";
    }).join("");
  }

  function pintaAsm(n, L) {
    const caja = q(n === "O0" ? ".a0" : ".a2");
    caja.classList.toggle("elegida", L > 0);
    caja.innerHTML = D[n].funciones.map(f => '<div class="as-fn">&lt;' + esc(f.nombre) + "&gt;</div>" + f.instrucciones.map(i => {
      const l = deLinea(i), cl = relleno(i) ? " relleno" : L > 0 && l === L ? (i.de ? " copia" : " sel") : L > 0 && i.en === L ? " copia" : "";
      return '<div class="as-in' + cl + '" data-l="' + (l || "") + '"><span class="d">' + i.dir.toString(16) + '</span><span class="l">' + (l || "") + "</span><span>" + esc(i.texto) + "</span>" +
        (i.de ? '<span class="de">de ' + esc(i.de) + "</span>" : "") + "</div>";
    }).join("")).join("");
  }

  function narra(L) {
    if (L <= 0) return "Con " + cod("-O0") + ", GCC traduce cada línea por separado: " + instr(total("O0")) + " en las funciones del programa. Con " + cod("-O2") +
      ", " + instr(total("O2")) + ". Las dos versiones escriben lo mismo. Elige una línea para ver qué ha sido de ella; a la izquierda del programa, cuántas instrucciones tiene en cada versión.";
    const t = (lineas[L - 1] || "").trim(), a = propias("O0", L), b = propias("O2", L), c = copiadas("O2", L);
    const partes = ["Línea " + L + ", " + cod(t) + ": con " + cod("-O0") + ", " + (a.length ? instr(a.length) : "ninguna instrucción") +
      "; con " + cod("-O2") + ", " + (b.length ? instr(b.length) : "ninguna") + "."];
    const deOtra = b.filter(i => i.de), origenes = [...new Set(deOtra.map(i => i.de))];
    if (deOtra.length) partes.push((deOtra.length === b.length ? (b.length === 1 ? "Es una instrucción copiada" : "Todas son instrucciones copiadas") : instr(deOtra.length) + " son copiadas") +
      " de " + lista(origenes.map(cod)) + " (en azul): en lugar de llamar a la función, GCC ha puesto su código aquí.");
    const sitios = [...new Set(b.map(i => i.funcion))];
    if (b.length && sitios.length > 1) partes.push("Con " + cod("-O2") + " salen en " + lista(sitios.map(cod)) + ": el código de la función se ha copiado dentro de la que la llama.");
    if (c.length) {
      const de = [...new Set(c.map(i => i.de).filter(Boolean))];
      partes.push("Además, con " + cod("-O2") + " hay aquí " + instr(c.length) + " copiadas de " + (de.length ? lista(de.map(cod)) : "otra función") +
        ": en lugar de llamar a la función, GCC ha puesto su código en esta línea (en azul).");
    }
    if (notas[L]) partes.push(notas[L]);
    return partes.join(" ");
  }

  function pinta() {
    const L = k >= 0 ? conInstr[k] : 0;
    pintaCodigo(L);
    pintaAsm("O0", L);
    pintaAsm("O2", L);
    q(".as-narr").innerHTML = narra(L);
    q(".as-cuenta").textContent = L ? "línea " + L : "todo";
    q(".atras").disabled = k < 0;
    q(".sig").disabled = k >= conInstr.length - 1;
  }
  const elige = L => { const j = conInstr.indexOf(L); if (j >= 0) { k = j; pinta(); } };
  q(".sig").onclick = () => { k = Math.min(k + 1, conInstr.length - 1); pinta(); };
  q(".atras").onclick = () => { k = Math.max(k - 1, -1); pinta(); };
  q(".todo").onclick = () => { k = -1; pinta(); };
  q(".as-codigo").onclick = e => { const l = e.target.closest(".ln[data-l]"); if (l) elige(Number(l.dataset.l)); };
  el.querySelectorAll(".as-asm").forEach(c => { c.onclick = e => { const i = e.target.closest(".as-in[data-l]"); if (i && i.dataset.l) elige(Number(i.dataset.l)); }; });
  pinta();
}

export default { render };
