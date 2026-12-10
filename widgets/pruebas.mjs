// pruebas.mjs · un programa con sus pruebas, y lo que dice gcov de cada línea (AC Institut · anywidget)
// Enseña el programa y, para cada ejecución (con unas opciones u otras: -DNDEBUG, sanitizers…), lo que
// escribe, qué pruebas pasan y cuáles fallan, y cuántas veces se ha ejecutado cada línea (gcov). Las
// líneas que no ha ejecutado ninguna prueba salen en ocre.
// Todo sale de datos/pruebas/NOMBRE.json, que escribe herramientas/probar.py con GCC y gcov de verdad:
// el visualizador no calcula nada, solo lo cuenta.
const ESTILOS = `
.pr{ --acento:#7A1F36; --suave:#F6F0EE; --oscuro:#5A1628; --banda:#6B6B6B; --filete:#9A9A9A; --fila:#D4D4D4;
  --fondo:#F4F4F4; --sub:#333; --tinta:#111; --ocre:#7A5A1F; --ocresuave:#F3E6C8; --verde:#2D5A48;
  --titulo:"Montserrat","Helvetica Neue",Arial,sans-serif; --texto:"Arimo","Liberation Sans",Arial,sans-serif;
  --mono:"IBM Plex Mono",ui-monospace,Menlo,monospace;
  font:400 15px/1.55 var(--texto); color:var(--tinta); background:#fff; display:flex; flex-direction:column; gap:16px;
  padding:16px; border:1px solid var(--fila); border-radius:10px; margin:1.25rem 0; }
.pr *{ box-sizing:border-box; min-width:0; }
.pr p{ margin:0; }
.pr-cab{ display:flex; justify-content:space-between; align-items:baseline; gap:10px; flex-wrap:wrap; }
.pr-tit{ font:700 18px/1.2 var(--titulo); }
.pr-etq{ font:600 10.5px/1 var(--titulo); letter-spacing:.1em; text-transform:uppercase; color:var(--acento);
  border:1.5px solid var(--acento); border-radius:6px; padding:5px 8px; }
.pr-idea{ border-left:4px solid var(--acento); padding:2px 0 2px 12px; color:var(--sub); }
.pr-caja{ border:2px solid var(--tinta); background:#fff; }
.pr-barra{ background:var(--acento); color:#fff; padding:6px 12px; font:600 10.5px/1.2 var(--titulo); letter-spacing:.12em;
  text-transform:uppercase; display:flex; justify-content:space-between; gap:2px 8px; flex-wrap:wrap; }
.pr-barra.negro{ background:var(--tinta); }
pre.pr-codigo{ margin:0; font:400 14px/1.85 var(--mono); overflow-x:auto; background:var(--fondo); padding:6px 0; border:0; }
.pr .ln{ display:flex; align-items:center; white-space:pre; padding-right:12px; border-left:4px solid transparent; min-width:max-content; }
.pr .ln .cu{ width:5.5ch; flex:none; text-align:right; font-size:12px; color:var(--banda); margin-right:6px; }
.pr .ln .no{ width:2.4ch; flex:none; text-align:right; color:var(--filete); margin-right:12px; }
.pr .ln.nunca{ border-left-color:var(--ocre); background:var(--ocresuave); }
.pr .ln.nunca .cu{ color:var(--ocre); font-weight:600; }
.pr .ln.medias .cu{ color:var(--ocre); }
.pr .ln.error{ border-left-color:var(--acento); background:#F2DDE2; }
.pr .kw{ color:var(--acento); font-weight:600; } .pr .ty{ color:var(--oscuro); } .pr .str{ color:#4A5A2A; }
.pr .num{ color:#1E4A6B; } .pr .com{ color:var(--filete); font-style:italic; } .pr .pp{ color:#7A5A1F; }
.pr-pie{ padding:6px 12px; font:400 13px/1.5 var(--texto); color:var(--sub); border-top:1px solid var(--fila); }
.pr-narr{ background:var(--suave); border-left:4px solid var(--acento); padding:10px 14px; min-height:3.2em; }
.pr-narr code, .pr code{ font:400 13px/1.4 var(--mono); background:#fff; padding:1px 4px; border-radius:3px; }
.pr-narr code{ white-space:pre-wrap; }
.pr-pestanas{ display:flex; gap:8px; flex-wrap:wrap; }
.pr-pestanas button{ font:600 14px/1 var(--titulo); min-height:40px; padding:0 14px; border:2px solid var(--tinta); background:#fff; color:var(--tinta); border-radius:6px; cursor:pointer; }
.pr-pestanas button[aria-selected="true"]{ background:var(--acento); border-color:var(--acento); color:#fff; }
.pr-pestanas button:focus-visible{ outline:3px solid var(--acento); outline-offset:2px; }
pre.pr-term{ margin:0; padding:10px 12px; font:400 12.5px/1.45 var(--mono); background:#1B1B1B; color:#EDEDED; overflow:auto;
  max-height:30em; white-space:pre; }
pre.pr-term .prompt{ color:#9A9A9A; } pre.pr-term .avi{ color:#F2D38A; } pre.pr-term .ok{ color:#A8D5A2; } pre.pr-term .falla{ color:#FF8A80; font-weight:700; }
pre.pr-term .b{ font-weight:700; } pre.pr-term .c31{ color:#FF8A80; } pre.pr-term .c32{ color:#A8D5A2; }
pre.pr-term .c34{ color:#8EC3FF; } pre.pr-term .c35{ color:#E0A8F0; } pre.pr-term .fin{ color:#9A9A9A; font-style:italic; }
`;

const PLANTILLA = `
<div class="pr-cab"><p class="pr-tit"></p><span class="pr-etq"></span></div>
<p class="pr-idea"></p>
<div class="pr-pestanas" role="tablist"></div>
<div class="pr-caja"><div class="pr-barra"><span>Programa y pruebas</span><span>veces que se ejecuta cada línea</span></div><pre class="pr-codigo"></pre><p class="pr-pie"></p></div>
<p class="pr-narr" aria-live="polite"></p>
<div class="pr-caja"><div class="pr-barra negro"><span>Terminal</span><span class="quien"></span></div><pre class="pr-term"></pre></div>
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

// la salida del programa: los colores de ASan y UBSan, y las pruebas en verde (ok) o en rojo (FALLA)
function terminal(texto) {
  let out = "", abierto = false, b = false, c = 0;
  for (const linea of texto.split("\n")) {
    if (!/\x1b/.test(linea)) {
      out += /^ok /.test(linea) ? '<span class="ok">' + esc(linea) + "</span>\n" : /^FALLA /.test(linea) ? '<span class="falla">' + esc(linea) + "</span>\n" : esc(linea) + "\n";
      continue;
    }
    for (const p of linea.split(/(\x1b\[[0-9;]*m)/)) {
      const m = p.match(/^\x1b\[([0-9;]*)m$/);
      if (!m) { out += esc(p); continue; }
      for (const n of (m[1] || "0").split(";").map(Number)) {
        if (n === 0) { b = false; c = 0; } else if (n === 1) b = true; else if (n >= 30 && n <= 37) c = n;
      }
      if (abierto) out += "</span>";
      abierto = b || c;
      if (abierto) out += '<span class="' + [b ? "b" : "", c ? "c" + c : ""].join(" ").trim() + '">';
    }
    if (abierto) { out += "</span>"; abierto = false; b = false; c = 0; }
    out += "\n";
  }
  return out.replace(/\n$/, "");
}

function render({ model, el }) {
  const C = model.get("config") || {};
  const archivo = model.get("archivo");
  if (!archivo) { el.textContent = "Faltan las pruebas: ejecuta herramientas/probar.py sobre este programa."; return; }
  el.innerHTML = '<p style="font:500 13px/1.4 sans-serif;color:#6B6B6B;margin:0;padding:12px 0">Cargando el visualizador…</p>';
  return fetch(new URL("../" + archivo, import.meta.url))
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(t => { el.innerHTML = ""; dibuja(el, C, t); })
    .catch(() => { el.textContent = "No se ha podido cargar el visualizador (" + archivo + ")."; });
}

function dibuja(el, C, D) {
  el.innerHTML = "<style>" + ESTILOS + '</style><div class="pr">' + PLANTILLA + "</div>";
  const q = s => el.querySelector(s);
  const lineas = D.codigo.replace(/\n$/, "").split("\n");
  const E = D.ejecuciones;
  q(".pr-tit").textContent = C.titulo || "";
  q(".pr-etq").textContent = C.etiqueta || "";
  q(".pr-idea").textContent = C.idea || "";
  if (!C.idea) q(".pr-idea").style.display = "none";
  if (E.length < 2) q(".pr-pestanas").style.display = "none";
  const notas = C.notas || {};
  let k = 0;
  const fin = e => e.senal ? "muere con la señal " + cod(e.senal) : "termina con el código " + e.codigo_salida;

  function narra(e, errLinea) {
    const s = sinColor(e.salida), lin = s.split("\n");
    const oks = lin.filter(l => /^ok /.test(l)).length, fallas = lin.filter(l => /^FALLA /.test(l)).map(l => l.replace(/^FALLA\s+/, ""));
    const partes = [];
    // si el programa se para a medias, la prueba que estaba en marcha no llega a escribir nada
    const parado = !!(e.senal || /ERROR: AddressSanitizer/.test(s));
    const pasan = n => n === 1 ? "Pasa 1 prueba" : "Pasan " + n + " pruebas";
    const falla = () => " falla" + (fallas.length > 1 ? "n " : " ") + lista(fallas.map(cod));
    partes.push((oks + fallas.length === 0 ? "No llega a terminar ninguna prueba." :
      parado ? pasan(oks) + (fallas.length ? " y" + falla() : "") + "; la siguiente ya no termina." :
      fallas.length ? "Pasan " + oks + " de " + (oks + fallas.length) + " pruebas. F" + falla().slice(2) + "." :
      oks === 1 ? "Pasa la única prueba." : "Pasan las " + oks + " pruebas.") +
      " El programa " + fin(e) + (e.senal ? "." : e.codigo_salida === 0 ? ": todo bien." : ": algo ha fallado."));
    const asr = s.match(/Assertion `(.*)' failed\./);
    if (asr) partes.push("Lo ha parado un " + cod("assert") + ": " + cod(asr[1]) + " no se cumple en la línea " + errLinea + ", así que " + cod("assert") + " escribe el aviso y aborta el programa (" + cod("SIGABRT") + ").");
    else if (e.senal === "SIGFPE") partes.push("Ha dividido entre 0 en la línea " + (errLinea || "?") + ": la señal " + cod("SIGFPE") + " mata el programa, sin decir nada.");
    const asan = s.match(/ERROR: AddressSanitizer: ([\w-]+)/);
    if (asan) partes.push("AddressSanitizer lo para en la línea " + errLinea + ": " + cod(asan[1]) + ".");
    const ub = [...s.matchAll(/programa\.c:(\d+):\d+: runtime error: ([^\n]*)/g)];
    if (ub.length) partes.push("UBSan avisa en la línea " + ub[0][1] + ": " + cod(ub[0][2]) + (ub.length > 1 ? " (y " + (ub.length - 1) + " veces más)" : ". Lo dice una sola vez, aunque pase muchas más") + ".");
    const cb = e.cobertura;
    if (cb) {
      const L = Object.entries(cb.lineas), nunca = L.filter(([, v]) => v[0] === 0).map(([n]) => +n), pct = cb.resumen.match(/Lines executed:([\d.]+)% of (\d+)/);
      partes.push("Según gcov, se han ejecutado " + (pct ? pct[1].replace(".", ",") + " % de las " + pct[2] + " líneas con código" : "las líneas que ves") + "." +
        (nunca.length ? " " + (nunca.length === 1 ? "Una no se ha ejecutado" : nunca.length + " no se han ejecutado") + " ninguna vez (en ocre): " + lista(nunca.map(n => "la " + n)) + "." : " No queda ninguna sin ejecutar."));
    } else partes.push(e.senal ? "Como ha muerto de una señal, no ha llegado a guardar los contadores de gcov: no hay cobertura." : "En esta ejecución no se mide la cobertura: con un sanitizer, GCC añade código a cada línea, y los contadores ya no dicen lo mismo.");
    if (notas[k + 1]) partes.push(notas[k + 1]);
    return partes.join(" ");
  }

  function pinta() {
    const e = E[k], s = sinColor(e.salida), cb = e.cobertura;
    el.querySelectorAll(".pr-pestanas button").forEach((b, j) => b.setAttribute("aria-selected", j === k ? "true" : "false"));
    // la línea del error: la que cita assert, ASan, UBSan o, si muere de SIGFPE, la última que se ejecutaba
    const m = s.match(/programa\.c:(\d+): \w+: Assertion/) || s.match(/#0 0x[0-9a-f]+ in \w+ \S*programa\.c:(\d+)/) || s.match(/programa\.c:(\d+):\d+: runtime error/);
    const errLinea = m ? +m[1] : e.senal === "SIGFPE" ? (C.lineaSenal || 0) : 0;
    q(".pr-codigo").innerHTML = lineas.map((l, j) => {
      const n = j + 1, c = cb && cb.lineas[n];
      const cl = n === errLinea ? " error" : c && c[0] === 0 ? " nunca" : c && c[1] ? " medias" : "";
      const cu = !cb ? "" : !c ? "-" : c[0] === 0 ? "#####" : c[0] + (c[1] ? "*" : "");
      return '<span class="ln' + cl + '"><span class="cu">' + cu + '</span><span class="no">' + n + "</span><span>" + (colorea(l) || " ") + "</span></span>";
    }).join("");
    q(".pr-pie").innerHTML = cb ? "A la izquierda, las veces que se ha ejecutado cada línea, según gcov; <b>#####</b>, ninguna (en ocre); con <b>*</b>, una parte de la línea no se ha ejecutado nunca; <b>-</b>, una línea sin código." +
      (errLinea ? " En vino, la línea donde se para." : "") : "Sin cobertura en esta ejecución." + (errLinea ? " En vino, la línea donde se para." : "");
    q(".quien").textContent = e.nombre;
    q(".pr-narr").innerHTML = narra(e, errLinea);
    q(".pr-term").innerHTML = '<span class="prompt">$ </span>' + esc(e.compilacion.orden) + "\n" +
      (e.compilacion.mensajes ? '<span class="avi">' + esc(e.compilacion.mensajes.replace(/\n$/, "")) + "</span>\n" : "") +
      '<span class="prompt">$ </span>' + esc(e.orden) + "\n" + terminal(e.salida.replace(/\n$/, "")) + "\n" +
      '<span class="fin">(' + (e.senal ? "señal " + e.senal : "código de salida " + e.codigo_salida) + ")</span>" +
      (cb ? '\n<span class="prompt">$ </span>gcov programa.c\n' + esc(cb.resumen.replace(/\n+$/, "")) : "");
    q(".pr-term").scrollTop = 0;
  }
  q(".pr-pestanas").innerHTML = E.map((e, j) => '<button role="tab" data-k="' + j + '">' + esc(e.nombre) + "</button>").join("");
  q(".pr-pestanas").onclick = ev => { const b = ev.target.closest("button[data-k]"); if (b) { k = Number(b.dataset.k); pinta(); } };
  pinta();
}

export default { render };
