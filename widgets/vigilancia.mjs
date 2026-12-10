// vigilancia.mjs · un programa con y sin vigilantes de la memoria (AC Institut · anywidget)
// Enseña el programa y lo que pasa al ejecutarlo de varias maneras: sin nada, con AddressSanitizer
// (ASan), con UndefinedBehaviorSanitizer (UBSan) o con Valgrind. Para cada ejecución, la terminal con
// lo que escriben el programa y la herramienta, y en el programa, las líneas que cita el informe.
// Todo sale de datos/vigilancia/NOMBRE.json, que escribe herramientas/vigilar.py con GCC, ASan, UBSan y
// Valgrind de verdad: el visualizador no calcula nada, solo lo cuenta.
const ESTILOS = `
.vg{ --acento:#7A1F36; --suave:#F6F0EE; --oscuro:#5A1628; --banda:#6B6B6B; --filete:#9A9A9A; --fila:#D4D4D4;
  --fondo:#F4F4F4; --sub:#333; --tinta:#111; --azul:#1E4A6B; --azulsuave:#E3ECF4; --ocre:#7A5A1F; --ocresuave:#F3EBDA;
  --titulo:"Montserrat","Helvetica Neue",Arial,sans-serif; --texto:"Arimo","Liberation Sans",Arial,sans-serif;
  --mono:"IBM Plex Mono",ui-monospace,Menlo,monospace;
  font:400 15px/1.55 var(--texto); color:var(--tinta); background:#fff; display:flex; flex-direction:column; gap:16px;
  padding:16px; border:1px solid var(--fila); border-radius:10px; margin:1.25rem 0; }
.vg *{ box-sizing:border-box; min-width:0; }
.vg p{ margin:0; }
.vg-cab{ display:flex; justify-content:space-between; align-items:baseline; gap:10px; flex-wrap:wrap; }
.vg-tit{ font:700 18px/1.2 var(--titulo); }
.vg-etq{ font:600 10.5px/1 var(--titulo); letter-spacing:.1em; text-transform:uppercase; color:var(--acento);
  border:1.5px solid var(--acento); border-radius:6px; padding:5px 8px; }
.vg-idea{ border-left:4px solid var(--acento); padding:2px 0 2px 12px; color:var(--sub); }
.vg-caja{ border:2px solid var(--tinta); background:#fff; }
.vg-barra{ background:var(--acento); color:#fff; padding:6px 12px; font:600 10.5px/1.2 var(--titulo); letter-spacing:.12em;
  text-transform:uppercase; display:flex; justify-content:space-between; gap:2px 8px; flex-wrap:wrap; }
.vg-barra.negro{ background:var(--tinta); }
pre.vg-codigo{ margin:0; font:400 14px/1.85 var(--mono); overflow-x:auto; background:var(--fondo); padding:6px 0; border:0; }
.vg .ln{ display:flex; align-items:center; white-space:pre; padding-right:12px; border-left:4px solid transparent; min-width:max-content; }
.vg .ln .no{ width:2.4ch; flex:none; text-align:right; color:var(--filete); margin:0 12px 0 8px; }
.vg .ln.error{ border-left-color:var(--acento); background:#F2DDE2; }
.vg .ln.camino{ border-left-color:var(--filete); background:#ECECEC; }
.vg .ln.reservado{ border-left-color:var(--azul); background:var(--azulsuave); }
.vg .ln.liberado{ border-left-color:var(--banda); background:#E6E6E6; }
.vg .ln.origen, .vg .ln.definida{ border-left-color:var(--ocre); background:var(--ocresuave); }
.vg .kw{ color:var(--acento); font-weight:600; } .vg .ty{ color:var(--oscuro); } .vg .str{ color:#4A5A2A; }
.vg .num{ color:#1E4A6B; } .vg .com{ color:var(--filete); font-style:italic; } .vg .pp{ color:#7A5A1F; }
.vg-pie{ padding:6px 12px; font:400 13px/1.5 var(--texto); color:var(--sub); border-top:1px solid var(--fila); display:flex; flex-wrap:wrap; gap:4px 14px; }
.vg-pie .m{ display:inline-flex; align-items:center; gap:6px; }
.vg-pie .m i{ width:12px; height:12px; border-left:4px solid; display:inline-block; }
.vg-narr{ background:var(--suave); border-left:4px solid var(--acento); padding:10px 14px; min-height:3.2em; }
.vg-narr code, .vg code{ font:400 13px/1.4 var(--mono); background:#fff; padding:1px 4px; border-radius:3px; }
.vg-pestanas{ display:flex; gap:8px; flex-wrap:wrap; }
.vg-pestanas button{ font:600 14px/1 var(--titulo); min-height:40px; padding:0 14px; border:2px solid var(--tinta); background:#fff; color:var(--tinta); border-radius:6px; cursor:pointer; }
.vg-pestanas button[aria-selected="true"]{ background:var(--acento); border-color:var(--acento); color:#fff; }
.vg-pestanas button:focus-visible{ outline:3px solid var(--acento); outline-offset:2px; }
pre.vg-term{ margin:0; padding:10px 12px; font:400 12.5px/1.45 var(--mono); background:#1B1B1B; color:#EDEDED; overflow:auto;
  max-height:30em; white-space:pre; }
pre.vg-term .prompt{ color:#9A9A9A; } pre.vg-term .avi{ color:#F2D38A; }
pre.vg-term .b{ font-weight:700; } pre.vg-term .c31{ color:#FF8A80; } pre.vg-term .c32{ color:#A8D5A2; }
pre.vg-term .c34{ color:#8EC3FF; } pre.vg-term .c35{ color:#E0A8F0; } pre.vg-term .fin{ color:#9A9A9A; font-style:italic; }
`;

const PLANTILLA = `
<div class="vg-cab"><p class="vg-tit"></p><span class="vg-etq"></span></div>
<p class="vg-idea"></p>
<div class="vg-pestanas" role="tablist"></div>
<div class="vg-caja"><div class="vg-barra"><span>Programa</span><span class="estado"></span></div><pre class="vg-codigo"></pre><p class="vg-pie"></p></div>
<p class="vg-narr" aria-live="polite"></p>
<div class="vg-caja"><div class="vg-barra negro"><span>Terminal</span><span class="quien"></span></div><pre class="vg-term"></pre></div>
`;

const NOMBRES = { sin: "Sin nada", asan: "ASan", ubsan: "UBSan", valgrind: "Valgrind" };
const LARGOS = { sin: "sin ninguna herramienta", asan: "con AddressSanitizer", ubsan: "con UndefinedBehaviorSanitizer", valgrind: "con Valgrind" };
const TIPOS_ASAN = {
  "heap-buffer-overflow": "salirse de un bloque del montón", "heap-use-after-free": "usar un bloque del montón ya liberado",
  "global-buffer-overflow": "salirse de una variable global", "stack-buffer-overflow": "salirse de una variable de la pila",
  "stack-use-after-return": "usar el marco de una función que ya ha vuelto", "attempting double-free": "liberar dos veces el mismo bloque",
  "attempting free on address which was not malloc()-ed": "liberar algo que no salió de malloc"
};
const MARCAS = { error: ["el error", "acento"], camino: ["desde dónde se llegó", "filete"], reservado: ["dónde se reservó el bloque", "azul"],
  liberado: ["dónde se liberó", "banda"], origen: ["de dónde sale el valor sin inicializar", "ocre"], definida: ["dónde se define la variable", "ocre"] };

const PALABRAS = new Set(("auto break case const constexpr continue default do else enum extern for goto if inline register restrict " +
  "return sizeof static static_assert struct switch typedef typeof union volatile while alignas alignof nullptr true false").split(" "));
const TIPOS = new Set("int char short long float double void bool signed unsigned size_t FILE".split(" "));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const cod = s => "<code>" + esc(s) + "</code>";
const lista = xs => xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + " y " + xs[xs.length - 1];
const sinColor = s => s.replace(/\x1b\[[0-9;]*m/g, "");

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

// los colores de la terminal (ASan y UBSan escriben en color si la salida es una terminal)
function ansi(texto) {
  let out = "", abierto = false, b = false, c = 0;
  const partes = texto.split(/(\x1b\[[0-9;]*m)/);
  for (const p of partes) {
    const m = p.match(/^\x1b\[([0-9;]*)m$/);
    if (!m) { out += esc(p); continue; }
    for (const n of (m[1] || "0").split(";").map(Number)) {
      if (n === 0) { b = false; c = 0; } else if (n === 1) b = true; else if (n >= 30 && n <= 37) c = n;
    }
    if (abierto) out += "</span>";
    abierto = b || c;
    if (abierto) out += '<span class="' + [b ? "b" : "", c ? "c" + c : ""].join(" ").trim() + '">';
  }
  return out + (abierto ? "</span>" : "");
}

// las líneas de programa.c que cita el informe, y para qué: el error, dónde se reservó el bloque…
function referencias(salida) {
  const refs = [];
  let seccion = null, primera = true;
  for (const l0 of sinColor(salida).split("\n")) {
    const l = l0.replace(/^==\d+==\s?/, "");
    let nueva = null;
    if (/ERROR: AddressSanitizer|^Invalid (read|write)|^Conditional jump|^Use of uninitialised|^Invalid free|^Mismatched free/.test(l.trim())) nueva = "error";
    else if (/allocated by thread|alloc'd|^\s*Block was alloc'd|Direct leak|Indirect leak|definitely lost in loss record|indirectly lost in loss record/.test(l)) nueva = "reservado";
    else if (/freed by thread|free'd/.test(l)) nueva = "liberado";
    else if (/Uninitialised value was created/.test(l)) nueva = "origen";
    if (nueva) { seccion = nueva; primera = true; }
    const u = l.match(/programa\.c:(\d+):\d+: runtime error: (.*)$/);
    if (u) { refs.push({ linea: +u[1], papel: "error", texto: u[2] }); continue; }
    const g = l.match(/global variable '(\w+)' defined in 'programa\.c:(\d+):\d+'/);
    if (g) refs.push({ linea: +g[2], papel: "definida", variable: g[1] });
    const m = l.match(/(?:programa\.c|\(programa\.c):(\d+)\)?/);
    if (m && seccion && !g) {
      refs.push({ linea: +m[1], papel: seccion === "error" && !primera ? "camino" : seccion });
      primera = false;
    }
  }
  return refs;
}

function render({ model, el }) {
  const C = model.get("config") || {};
  const archivo = model.get("archivo");
  if (!archivo) { el.textContent = "Faltan las ejecuciones: ejecuta herramientas/vigilar.py sobre este programa."; return; }
  el.innerHTML = '<p style="font:500 13px/1.4 sans-serif;color:#6B6B6B;margin:0;padding:12px 0">Cargando el visualizador…</p>';
  return fetch(new URL("../" + archivo, import.meta.url))
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(t => { el.innerHTML = ""; dibuja(el, C, t); })
    .catch(() => { el.textContent = "No se ha podido cargar el visualizador (" + archivo + ")."; });
}

function dibuja(el, C, D) {
  el.innerHTML = "<style>" + ESTILOS + '</style><div class="vg">' + PLANTILLA + "</div>";
  const q = s => el.querySelector(s);
  const lineas = D.codigo.replace(/\n$/, "").split("\n");
  const E = D.ejecuciones;
  q(".vg-tit").textContent = C.titulo || "";
  q(".vg-etq").textContent = C.etiqueta || "";
  q(".vg-idea").textContent = C.idea || "";
  if (!C.idea) q(".vg-idea").style.display = "none";
  const notas = C.notas || {};
  let k = 0;

  const programa = e => e.herramienta === "valgrind"
    ? sinColor(e.salida).split("\n").filter(l => l && !/^==\d+==/.test(l)).join("\n")
    : sinColor(e.salida).split("\n").filter(l => l && !/^(=+$|==\d+==|\s+#\d|SUMMARY:|Shadow|  0x|=>0x|  [A-Z][a-z]|\w.*(thread T0|byte\(s\)|region|global variable|runtime error)|Direct leak|Indirect leak)/.test(l)).join("\n");
  const fin = e => e.senal ? "muere con la señal " + cod(e.senal) : "termina con el código " + e.codigo_salida;
  const enLinea = L => "la línea " + L + " (" + cod((lineas[L - 1] || "").trim()) + ")";

  function narra(e, refs) {
    const s = sinColor(e.salida), err = refs.find(r => r.papel === "error"), res = refs.find(r => r.papel === "reservado"), lib = refs.find(r => r.papel === "liberado");
    const sale = programa(e);
    const escribe = sale ? "escribe " + cod(sale.replace(/\n/g, " · ")) : "no escribe nada";
    const partes = [];
    if (e.herramienta === "sin") partes.push("Compilado y ejecutado como siempre, el programa " + escribe + " y " + fin(e) + ". Nadie avisa de nada.");
    else if (e.herramienta === "asan") {
      const t = s.match(/ERROR: AddressSanitizer: ([\w-]+(?: [\w-]+)*?) on address/) || s.match(/ERROR: AddressSanitizer: (attempting double-free)/);
      const lk = s.match(/SUMMARY: AddressSanitizer: (\d+) byte\(s\) leaked in (\d+) allocation/);
      if (t) {
        const rw = s.match(/(READ|WRITE) of size (\d+)/), donde = s.match(/is located (\d+) bytes (after|before|inside of) (\d+)-byte region/);
        const glob = s.match(/is located (\d+) bytes (after|before) global variable '(\w+)'.*? of size (\d+)/);
        partes.push("AddressSanitizer para el programa en " + (err ? enLinea(err.linea) : "seco") + ": " + cod(t[1]) + (TIPOS_ASAN[t[1]] ? ", " + TIPOS_ASAN[t[1]] : "") + "." +
          (rw ? " Es una " + (rw[1] === "READ" ? "lectura" : "escritura") + " de " + rw[2] + " bytes" : "") +
          (donde ? ", " + (donde[2] === "inside of" ? "en el byte " + donde[1] + " de" : donde[1] === "0" && donde[2] === "after" ? "justo después del final de" : donde[1] + " bytes " + (donde[2] === "after" ? "después del final de" : "antes de")) + " un bloque de " + donde[3] + " bytes" +
            (res ? " que se reservó en la línea " + res.linea : "") + (lib ? " y se liberó en la línea " + lib.linea : "") + "." : glob ? ", " + (glob[1] === "0" ? "justo" : glob[1] + " bytes") + " después del final de la variable global " + cod(glob[3]) + ", de " + glob[4] + " bytes." : ".") +
          " El programa no sigue: " + fin(e) + ".");
      } else if (lk) {
        partes.push("El programa " + escribe + ", pero al terminar, LeakSanitizer (que va con ASan) encuentra " + lk[1] + " bytes que nadie ha liberado, en " + lk[2] + (lk[2] === "1" ? " bloque" : " bloques") +
          (res ? ", reservados en la línea " + res.linea : "") + ". Por eso " + fin(e) + ".");
      } else partes.push("AddressSanitizer no encuentra nada: el programa " + escribe + " y " + fin(e) + ".");
    } else if (e.herramienta === "ubsan") {
      const ub = refs.filter(r => r.papel === "error" && r.texto);
      partes.push(ub.length ? "UBSan avisa " + (ub.length === 1 ? "una vez" : ub.length === 2 ? "dos veces" : ub.length + " veces") + ", en el momento de cada operación, y deja seguir al programa: " +
        lista(ub.map(r => "en la línea " + r.linea + ", " + cod(r.texto))) + ". Después, el programa " + escribe + " y " + fin(e) + "."
        : "UBSan no encuentra nada: el programa " + escribe + " y " + fin(e) + ".");
    } else if (e.herramienta === "valgrind") {
      const errores = [...s.matchAll(/==\d+== (Invalid (?:read|write) of size \d+|Conditional jump or move depends on uninitialised value\(s\)|Use of uninitialised value of size \d+|Invalid free\(\) \/ delete \/ delete\[\] \/ realloc\(\))/g)].map(m => m[1]);
      const total = s.match(/ERROR SUMMARY: (\d+) errors?/), perdido = s.match(/definitely lost: ([\d,]+) bytes in ([\d,]+) blocks/);
      const errs = refs.filter(r => r.papel === "error");
      if (errores.length) partes.push("Valgrind avisa: " + lista(errores.map((x, j) => cod(x) + (errs[j] ? ", en la línea " + errs[j].linea : ""))) +
        (res ? "; el bloque se reservó en la línea " + res.linea : "") + (lib ? " y se liberó en la línea " + lib.linea : "") + (refs.some(r => r.papel === "origen") ? "; el valor sin inicializar viene de la línea " + refs.find(r => r.papel === "origen").linea : "") + ".");
      if (perdido && perdido[1] !== "0") partes.push((errores.length ? "" : "Mientras el programa va, Valgrind no ve nada raro. ") + "Al terminar, cuenta " + perdido[1] + " bytes en " + perdido[2] + (perdido[2] === "1" ? " bloque" : " bloques") + " perdidos (" + cod("definitely lost") + ")" + (res && !errores.length ? ", reservados en la línea " + res.linea : "") + ".");
      partes.push((errores.length ? "Avisa y deja seguir: el programa " : perdido && perdido[1] !== "0" ? "El programa " : "Valgrind no encuentra nada: el programa ") + escribe + " y " + fin(e) + "." + (total ? " Resumen: " + cod("ERROR SUMMARY: " + total[1] + " errors") + "." : ""));
    }
    if (notas[e.herramienta]) partes.push(notas[e.herramienta]);
    return partes.join(" ");
  }

  function pinta() {
    const e = E[k], refs = referencias(e.salida);
    el.querySelectorAll(".vg-pestanas button").forEach((b, j) => b.setAttribute("aria-selected", j === k ? "true" : "false"));
    const papel = {};
    for (const r of refs) if (!papel[r.linea] || r.papel === "error") papel[r.linea] = r.papel;
    q(".vg-codigo").innerHTML = lineas.map((l, j) => '<span class="ln' + (papel[j + 1] ? " " + papel[j + 1] : "") + '"><span class="no">' + (j + 1) + "</span><span>" + (colorea(l) || " ") + "</span></span>").join("");
    const usados = [...new Set(Object.values(papel))];
    q(".vg-pie").innerHTML = usados.length ? usados.map(p => '<span class="m"><i style="border-color:var(--' + MARCAS[p][1] + ')"></i>' + MARCAS[p][0] + "</span>").join("")
      : e.herramienta === "sin" ? "Sin herramientas, no hay informe." : "No hay informe: " + NOMBRES[e.herramienta] + " no ha encontrado nada.";
    q(".estado").textContent = NOMBRES[e.herramienta];
    q(".quien").textContent = LARGOS[e.herramienta];
    q(".vg-narr").innerHTML = narra(e, refs);
    q(".vg-term").innerHTML = '<span class="prompt">$ </span>' + esc(e.compilacion.orden) + "\n" +
      (e.compilacion.mensajes ? '<span class="avi">' + esc(e.compilacion.mensajes.replace(/\n$/, "")) + "</span>\n" : "") +
      '<span class="prompt">$ </span>' + esc(e.orden) + "\n" + ansi(e.salida.replace(/\n$/, "")) + "\n" +
      '<span class="fin">(' + (e.senal ? "señal " + e.senal : "código de salida " + e.codigo_salida) + ")</span>";
    q(".vg-term").scrollTop = 0;
  }
  q(".vg-pestanas").innerHTML = E.map((e, j) => '<button role="tab" data-k="' + j + '">' + NOMBRES[e.herramienta] + "</button>").join("");
  q(".vg-pestanas").onclick = ev => { const b = ev.target.closest("button[data-k]"); if (b) { k = Number(b.dataset.k); pinta(); } };
  pinta();
}

export default { render };
