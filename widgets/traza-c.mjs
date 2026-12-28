// traza-c.mjs · el visualizador de C (AC Institut · anywidget)
// Enseña un programa de C línea a línea, con la memoria a la vista: la pila (un marco por llamada,
// cada variable con su dirección y sus bytes) y el montón (los bloques de malloc). Arriba, lo que
// dice el compilador y lo que escribe el programa.
// Todo sale de datos/trazas/NOMBRE.json, que escribe herramientas/trazar.py con GCC y gdb:
// el visualizador no calcula nada, solo lo cuenta.
const ESTILOS = `
.tc{ --acento:#7A1F36; --suave:#F6F0EE; --oscuro:#5A1628; --banda:#6B6B6B; --filete:#9A9A9A; --fila:#D4D4D4;
  --fondo:#F4F4F4; --sub:#333; --tinta:#111; --si:#2D5A48; --sisuave:#E6EFEA; --monton:#1E4A6B; --montonsuave:#E8EFF5; --glob:#5A4A1E;
  --titulo:"Montserrat","Helvetica Neue",Arial,sans-serif; --texto:"Arimo","Liberation Sans",Arial,sans-serif;
  --mono:"IBM Plex Mono",ui-monospace,Menlo,monospace;
  font:400 15px/1.55 var(--texto); color:var(--tinta); background:#fff; display:flex; flex-direction:column; gap:16px;
  padding:16px; border:1px solid var(--fila); border-radius:10px; margin:1.25rem 0; }
.tc *{ box-sizing:border-box; min-width:0; }
.tc p{ margin:0; }
.tc-cab{ display:flex; justify-content:space-between; align-items:baseline; gap:10px; flex-wrap:wrap; }
.tc-tit{ font:700 18px/1.2 var(--titulo); }
.tc-etq{ font:600 10.5px/1 var(--titulo); letter-spacing:.1em; text-transform:uppercase; color:var(--acento);
  border:1.5px solid var(--acento); border-radius:6px; padding:5px 8px; }
.tc-idea{ border-left:4px solid var(--acento); padding:2px 0 2px 12px; color:var(--sub); }
.tc-caja{ border:2px solid var(--tinta); background:#fff; }
.tc-barra{ background:var(--acento); color:#fff; padding:6px 12px; font:600 10.5px/1.2 var(--titulo); letter-spacing:.12em;
  text-transform:uppercase; display:flex; justify-content:space-between; gap:2px 8px; flex-wrap:wrap; }
.tc-barra.negro{ background:var(--tinta); }
.tc-barra.azul{ background:var(--monton); }
pre.tc-codigo{ margin:0; font:400 14px/1.85 var(--mono); overflow-x:auto; background:var(--fondo); padding:6px 0; border:0; }
.tc .ln{ display:flex; align-items:center; white-space:pre; padding-right:12px; border-left:4px solid transparent; min-width:max-content; }
.tc .ln .fl{ width:20px; flex:none; text-align:center; font-size:11px; color:transparent; }
.tc .ln .no{ width:2.4ch; flex:none; text-align:right; color:var(--filete); margin-right:12px; }
.tc .ln.activa{ border-left-color:var(--acento); background:#F2DDE2; }
.tc .ln.activa .fl{ color:var(--acento); }
.tc .ln.error{ background:#F3E3E6; border-left-color:var(--acento); }
.tc .ln.aviso{ background:#FBF0D5; border-left-color:#B8862B; }
.tc .kw{ color:var(--acento); font-weight:600; } .tc .ty{ color:var(--oscuro); } .tc .str{ color:#4A5A2A; }
.tc .num{ color:#1E4A6B; } .tc .com{ color:var(--filete); font-style:italic; } .tc .pp{ color:#7A5A1F; }
pre.tc-term{ margin:0; padding:10px 12px; font:400 13px/1.4 var(--mono); background:#1B1B1B; color:#EDEDED; overflow-x:auto; min-height:3em; white-space:pre; }
pre.tc-term .prompt{ color:#9A9A9A; } pre.tc-term .err{ color:#F2A7B6; } pre.tc-term .avi{ color:#F2D38A; }
pre.tc-term .fin{ color:#9A9A9A; font-style:italic; } pre.tc-term .nuevo{ background:#3A4A40; }
pre.tc-term .lee{ color:#F2D38A; }
.tc-mem{ display:flex; flex-direction:column; gap:12px; padding:12px; }
.tc-arch{ margin-top:4px; border-left:2px solid var(--acento); padding-left:8px; display:flex; flex-direction:column; gap:1px; font:400 12.5px/1.5 var(--mono); }
.tc-arch .et{ color:var(--banda); margin-right:6px; } .tc-arch .cambia{ background:var(--suave); }
.tc-arch .tx{ font-weight:700; white-space:pre-wrap; word-break:break-all; }
.tc-disco{ display:flex; flex-direction:column; gap:10px; padding:10px 12px; }
.tc-disco .arch-cab{ font:600 12.5px/1.3 var(--mono); display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; }
.tc-disco .arch-cab .tam{ color:var(--banda); font-weight:400; }
.tc-disco pre{ margin:4px 0 0; padding:6px 8px; font:400 13px/1.4 var(--mono); background:var(--fondo); border:1px solid var(--fila); border-radius:4px; white-space:pre-wrap; word-break:break-all; min-height:1.4em; }
.tc-disco pre .nuevo{ background:var(--suave); }
.tc-disco .vacio{ color:var(--banda); font-style:italic; }
.tc-sec{ font:700 11px/1 var(--titulo); letter-spacing:.1em; text-transform:uppercase; color:var(--banda); }
.tc-marco{ border:2px solid var(--acento); border-radius:6px; overflow:hidden; }
.tc-marco.viejo{ border-color:var(--fila); }
.tc-marco-cab{ background:var(--acento); color:#fff; font:600 12.5px/1.2 var(--mono); padding:5px 10px; display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; }
.tc-marco.viejo .tc-marco-cab{ background:var(--fondo); color:var(--banda); }
.tc-var{ padding:7px 10px; border-top:1px solid var(--fila); display:flex; flex-direction:column; gap:2px; }
.tc-var:first-of-type{ border-top:0; }
.tc-var .l1{ display:flex; flex-wrap:wrap; gap:2px 10px; align-items:baseline; font:500 14px/1.35 var(--mono); }
.tc-var .ty{ color:var(--banda); font-weight:400; }
.tc-var .nm{ font-weight:700; }
.tc-var .vl{ font-weight:700; color:var(--tinta); }
.tc-var .l2{ font:400 12px/1.4 var(--mono); color:var(--banda); display:flex; flex-wrap:wrap; gap:2px 10px; }
.tc-var .exacto{ flex-basis:100%; color:var(--oscuro); }
.tc-var .bits{ flex-basis:100%; color:var(--tinta); letter-spacing:.02em; }
.tc-var .bits .et{ color:var(--banda); margin-right:6px; }
.tc-var .bytes span{ display:inline-block; padding:0 2px; border:1px solid var(--fila); border-radius:2px; margin-right:2px; background:#fff; }
.tc-elems{ display:flex; flex-direction:column; gap:1px; margin-top:4px; border-left:2px solid var(--fila); padding-left:8px; }
.tc-el{ display:flex; flex-wrap:wrap; gap:0 10px; align-items:baseline; font:400 12.5px/1.5 var(--mono); }
.tc-el .ix{ color:var(--banda); min-width:3ch; }
.tc-el .vl{ font-weight:700; min-width:3ch; }
.tc-el .dir{ color:var(--banda); font-size:11.5px; }
.tc-el .off{ color:var(--banda); font-size:11.5px; min-width:3.5ch; }
.tc-campos .tc-el .ix{ min-width:7ch; }
.tc-el.relleno{ color:var(--banda); font-style:italic; }
.tc-el.relleno .vl{ font-weight:400; }
.tc-el.relleno .bytes span{ border-style:dashed; color:var(--filete); }
.tc-el.cambia{ background:var(--sisuave); }
.tc-el.cambia .vl{ color:var(--si); }
.tc-var.cambia{ background:var(--sisuave); }
.tc-var.cambia .vl{ color:var(--si); }
.tc-var.nueva{ background:var(--sisuave); }
.tc-var.sinvalor .vl{ color:var(--banda); font-weight:400; }
.tc-var.antes{ opacity:.45; }
.tc-var .nota{ font:600 10px/1 var(--titulo); letter-spacing:.06em; text-transform:uppercase; color:var(--banda); border:1px dashed var(--filete); border-radius:3px; padding:2px 4px; }
.tc .ptr{ color:var(--acento); font-weight:700; }
.tc .ptr.mon{ color:var(--monton); }
.tc .ptr.mal{ color:#8A5A00; }
.tc-glob{ border:2px solid var(--glob); border-radius:6px; overflow:hidden; }
.tc-glob-cab{ background:var(--glob); color:#fff; font:600 12.5px/1.2 var(--mono); padding:5px 10px; display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; }
.tc-var .secc{ font:600 11px/1 var(--mono); color:var(--glob); border:1px solid var(--glob); border-radius:3px; padding:1px 4px; }
.tc-bloque{ border:2px solid var(--monton); border-radius:6px; overflow:hidden; }
.tc-bloque.libre{ border-style:dashed; border-color:var(--filete); }
.tc-bloque-cab{ background:var(--monton); color:#fff; font:600 12.5px/1.2 var(--mono); padding:5px 10px; display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; }
.tc-bloque.libre .tc-bloque-cab{ background:var(--fondo); color:var(--banda); text-decoration:line-through; }
.tc-bloque.nuevo{ box-shadow:0 0 0 3px var(--montonsuave); }
.tc-bloque.perdido{ border-color:#B8862B; }
.tc-dentro{ margin:2px 8px 8px; border-top:1px dashed var(--fila); padding-top:4px; }
.tc-dentro .tit{ font:600 11.5px/1.6 var(--mono); color:var(--banda); }
.tc-pal .bytes span, .tc-cabecera .bytes span{ display:inline-block; padding:0 2px; border:1px solid var(--fila); border-radius:2px; margin-right:2px; background:#fff; }
.tc-pal{ display:flex; flex-wrap:wrap; gap:0 10px; align-items:baseline; font:400 12.5px/1.55 var(--mono); padding:1px 4px; border-radius:3px; }
.tc-pal .off{ color:var(--banda); min-width:7ch; }
.tc-pal .qu{ font-weight:700; min-width:12ch; }
.tc-pal.libre{ color:var(--banda); font-style:italic; }
.tc-pal.libre .qu{ font-weight:400; }
.tc-pal.libre .bytes span{ border-style:dashed; color:var(--filete); }
.tc-pal.guarda{ background:var(--fondo); }
.tc-pal.canario .qu{ color:#8A5A00; }
.tc-pal.cambia{ background:var(--sisuave); }
.tc-pal .a{ flex-basis:100%; color:var(--sub); font-size:12px; padding-left:8ch; }
.tc-cabecera{ font:400 12.5px/1.55 var(--mono); padding:4px 10px; border-bottom:1px dashed var(--fila); color:var(--sub); display:flex; flex-wrap:wrap; gap:0 10px; align-items:baseline; }
.tc-cabecera .et{ color:var(--banda); }
.tc-cabecera b{ color:var(--tinta); }
.tc-bloque.perdido .tc-bloque-cab{ background:#8A5A00; }
.tc-vacio{ font-size:14px; color:var(--banda); font-style:italic; }
.tc-narr{ min-height:4.4em; padding:10px 12px; background:var(--suave); border-left:4px solid var(--acento); }
.tc-narr code{ font:500 13px/1 var(--mono); background:#fff; padding:2px 5px; border-radius:4px; }
.tc-narr.error{ background:#F3E3E6; }
.tc-mandos{ display:flex; gap:8px; flex-wrap:wrap; align-items:center; }
.tc-mandos button{ font:600 14px/1 var(--titulo); min-height:40px; padding:0 14px; border:2px solid var(--tinta); background:#fff; color:var(--tinta); border-radius:6px; cursor:pointer; }
.tc-mandos button.pri{ background:var(--acento); border-color:var(--acento); color:#fff; }
.tc-mandos button:disabled{ opacity:.4; cursor:default; }
.tc-mandos button:focus-visible{ outline:3px solid var(--acento); outline-offset:2px; }
.tc-cuenta{ font:500 12.5px/1 var(--mono); color:var(--banda); margin-left:auto; }
`;

const PLANTILLA = `
<div class="tc-cab"><p class="tc-tit"></p><span class="tc-etq"></span></div>
<p class="tc-idea"></p>
<div class="tc-caja"><div class="tc-barra"><span>Programa</span><span class="tc-donde"></span></div><pre class="tc-codigo"></pre></div>
<div class="tc-caja tc-caja-mem"><div class="tc-barra negro"><span>Memoria</span><span class="tc-mem-tam"></span></div><div class="tc-mem"></div></div>
<p class="tc-narr" aria-live="polite"></p>
<div class="tc-caja"><div class="tc-barra negro"><span>Terminal</span><span>GCC y el programa</span></div><pre class="tc-term"></pre></div>
<div class="tc-caja tc-caja-disco" hidden><div class="tc-barra negro"><span>Archivos</span><span>en el disco</span></div><div class="tc-disco"></div></div>
<div class="tc-mandos"><button class="atras" aria-label="Paso atrás">◀</button><button class="pri paso">Paso ▶</button>
  <button class="repro">Reproducir</button><button class="reini">Reiniciar</button><span class="tc-cuenta"></span></div>
`;

const PALABRAS = new Set(("auto break case const constexpr continue default do else enum extern for goto if inline register restrict " +
  "return sizeof static static_assert struct switch typedef typeof union volatile while alignas alignof nullptr true false").split(" "));
const TIPOS = new Set("int char short long float double void bool signed unsigned size_t FILE".split(" "));
// lo que quiere decir cada señal con la que el sistema para un programa
const SENALES = {
  SIGSEGV: " (violación de segmento): ha intentado usar una dirección de memoria que no es suya, o escribir donde solo se puede leer.",
  SIGFPE: " (excepción aritmética): ha hecho una cuenta imposible, como dividir un entero entre cero.",
  SIGABRT: " (abortar): el propio programa, o una comprobación de la biblioteca, ha pedido pararlo.",
  SIGILL: " (instrucción ilegal): el procesador ha encontrado algo que no es una instrucción válida.",
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const hex = n => "0x" + Number(n).toString(16);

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

// ── los valores, en palabras y en bytes ─────────────────────────────────────────────────────────────
function texto(v, donde) {
  if (!v) return "?";
  // en el laboratorio: memoria que el programa aún no ha escrito (en el de verdad habría restos de antes)
  if (v.sinValor && !v.elementos && !(v.campos && v.campos.some(c => !c.sinValor))) return "¿?";
  if (v.clase === "puntero") return v.valor === 0 ? "NULL" : hex(v.valor);
  if (v.clase === "char" && /unsigned/.test(v.tipo)) return String(v.valor);
  if (v.clase === "char") return v.valor + (v.valor >= 32 && v.valor < 127 ? " '" + String.fromCharCode(v.valor) + "'" : v.valor === 0 ? " '\\0'" : "");
  if (v.clase === "array") {
    if (v.texto !== undefined && !v.sinValor && v.elementos.length && v.elementos[0].clase === "char") return '"' + v.texto.replace(/\n/g, "↵") + '"';
    return "{" + v.elementos.map(e => texto(e, donde)).join(", ") + "}";
  }
  if (v.clase === "struct" || v.clase === "union") return "{" + v.campos.map(c => "." + c.nombre + " = " + texto(c, donde)).join(", ") + "}";
  return String(v.valor);
}
// en la narración, un puntero a un texto dice también qué texto es: 0x555555556004 ("sol");
// y un array de punteros así, elemento a elemento
function conTexto(v) {
  if (v && v.clase === "puntero" && v.valor && v.cadena !== undefined) return hex(v.valor) + ' ("' + v.cadena + '")';
  if (v && v.clase === "puntero" && v.valor && v.funcion !== undefined) return hex(v.valor) + " (" + v.funcion + ")";
  if (v && v.sinDireccion) return "¿? (" + v.funcion + ")";
  if (v && v.clase === "array" && v.elementos.some(e => e.clase === "puntero" && e.valor && e.cadena !== undefined || e.clase === "struct"))
    return "{" + v.elementos.map(conTexto).join(", ") + "}";
  if (v && v.clase === "struct" && v.campos) return "{" + v.campos.map(c => "." + c.nombre + " = " + conTexto(c)).join(", ") + "}";
  return texto(v);
}
// a qué apunta un puntero que recibe una función, si es una variable del programa: « (v[0])». Con un
// puntero sin tipo (void *), el elemento del array en el que empieza, sin bajar a sus campos
function aQue(v, sitios) {
  if (!v || v.clase !== "puntero" || !v.valor || v.funcion !== undefined || v.cadena !== undefined) return "";
  for (const s of sitios) {
    if (s.monton || v.valor < s.dir || v.valor >= s.dir + Math.max(s.tam, 1)) continue;
    const desp = v.valor - s.dir;
    if (desp === 0 && !s.v.elementos) return " (la dirección de <code>" + esc(s.nombre) + "</code>)";
    if (s.v.elementos && s.v.elementos.length) {
      const t = s.v.elementos[0].tam || 1;
      if (desp % t === 0) return " (la dirección de <code>" + esc(s.nombre + "[" + desp / t + "]") + "</code>)";
    }
    return "";
  }
  return "";
}
// gdb llama _Bool al tipo bool (su nombre antiguo); en C23 se escribe bool
const nombreTipo = t => String(t).replace(/\b_Bool\b/g, "bool");
// el número que guardan de verdad los bytes de un float o un double, si no es el que se ve
function exacto(v) {
  if (v.clase !== "real" || !v.exacto) return "";
  const corto = String(v.valor), ex = v.exacto.includes(".") ? v.exacto.replace(/0+$/, "").replace(/\.$/, "") : v.exacto;
  if (ex === corto || Number(ex) === Number(corto) && ex.length <= corto.length) return "";
  return ex.length > 26 ? ex.slice(0, 26) + "…" : ex;
}
function bytesHtml(b, max = 16) {
  if (!b) return "";
  const pares = b.match(/../g) || [];
  return pares.slice(0, max).map(p => "<span>" + p + "</span>").join("") + (pares.length > max ? "…" : "");
}

// los bits de un entero, a partir de sus bytes (que están en la memoria con el de menos peso primero):
// el byte de más peso primero, como se escribe un número, un grupo de 8 por byte
function bitsDe(b) {
  const pares = (b || "").match(/../g) || [];
  return pares.reverse().map(x => parseInt(x, 16).toString(2).padStart(8, "0"));
}
// los mismos, sin los bytes enteros a cero de delante (siempre queda uno), y los 32 si es negativo
function bitsCortos(v) {
  const g = bitsDe(v.bytes);
  const negativo = typeof v.valor === "number" && v.valor < 0;
  if (negativo) return g.join(" ");
  while (g.length > 1 && g[0] === "00000000") g.shift();
  return g.join(" ");
}

function render({ model, el }) {
  const C = model.get("config") || {};
  const archivo = model.get("archivo");
  if (!archivo) { el.textContent = "Falta la traza: ejecuta herramientas/trazar.py sobre este programa."; return; }
  el.innerHTML = '<p style="font:500 13px/1.4 sans-serif;color:#6B6B6B;margin:0;padding:12px 0">Cargando el visualizador…</p>';
  return fetch(new URL("../" + archivo, import.meta.url))
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(t => { el.innerHTML = ""; dibuja(el, C, t); })
    .catch(() => { el.textContent = "No se ha podido cargar el visualizador (" + archivo + ")."; });
}

function dibuja(el, C, D) {
  el.innerHTML = "<style>" + ESTILOS + '</style><div class="tc">' + PLANTILLA + "</div>";
  const q = s => el.querySelector(s);
  const lineas = D.codigo.replace(/\n$/, "").split("\n");
  q(".tc-tit").textContent = C.titulo || "";
  q(".tc-etq").textContent = C.etiqueta || "";
  q(".tc-idea").textContent = C.idea || "";
  if (!C.idea) q(".tc-idea").style.display = "none";
  const notas = C.notas || {};

  // los mensajes del compilador: «programa.c:5:3: warning: …», con la línea a la que se refieren
  const mensajes = (D.compilacion.mensajes || "").split("\n").filter(Boolean);
  const lineasMensaje = {};
  mensajes.forEach(m => { const r = m.match(/^programa\.c:(\d+):\d+: (warning|error)/); if (r && lineasMensaje[r[1]] !== "error") lineasMensaje[r[1]] = r[2]; });
  // los del enlazador: «…/programa.c:7:(.text+0x19): undefined reference to `doble'»
  mensajes.forEach(m => { const r = m.match(/(?:^|\/)programa\.c:(\d+):\(/); if (r) lineasMensaje[r[1]] = "error"; });
  const enlazador = mensajes.some(m => /collect2: error: ld returned|^\/usr\/bin\/ld: /.test(m));
  const compila = D.compilacion.ok;
  const pasos = compila ? D.pasos.slice() : [];
  // el último paso: el programa ha terminado (o se ha roto)
  const total = compila ? pasos.length + 1 : 1;
  let k = 0, timer = null;

  // ── quién es quién en la memoria: para decir a dónde apunta cada puntero ──
  function mapa(paso) {
    const sitios = [];
    paso.pila.forEach((m, i) => m.variables.forEach(v => sitios.push({ nombre: v.nombre, v, dir: v.dir, tam: v.tam, marco: i, f: m.funcion })));
    (paso.globales || []).forEach(v => sitios.push({ nombre: v.nombre, v, dir: v.dir, tam: v.tam, global: true }));
    (paso.monton || []).forEach((b, i) => sitios.push({ nombre: "bloque " + (i + 1), v: b, dir: b.dir, tam: b.tam, monton: true, vivo: b.vivo, n: i + 1 }));
    return sitios;
  }
  // el nombre de lo que hay desp bytes dentro de v: un elemento (a[2]), un campo (a.nota), los dos
  // (clase[2].nota)… hasta llegar a algo del tamaño que señala el puntero (tam), si se sabe
  function nombreDentro(v, base, desp, tam) {
    if (tam && desp === 0 && tam === v.tam) return base;
    if (v.elementos && v.elementos.length) {
      const t = v.elementos[0].tam || 1, i = Math.floor(desp / t), e = v.elementos[i];
      return e ? nombreDentro(e, base + "[" + i + "]", desp - i * t, tam) : base + "[" + i + "]";
    }
    if (v.clase === "struct" && v.campos) {
      const c = v.campos.find(c => desp >= c.desplazamiento && desp < c.desplazamiento + Math.max(c.tam, 1));
      if (c) return nombreDentro(c, base + "." + c.nombre, desp - c.desplazamiento, tam);
    }
    return desp ? base + " + " + desp : base;
  }
  function destino(dir, sitios, tam) {
    if (!dir) return null;
    for (const s of sitios) {
      if (dir >= s.dir && dir < s.dir + Math.max(s.tam, 1)) {
        const nombre = nombreDentro(s.v, s.nombre, dir - s.dir, tam);
        return { nombre, monton: !!s.monton, libre: s.monton && !s.vivo };
      }
    }
    return { nombre: "fuera", fuera: true };
  }
  function flecha(v, sitios) {
    // en el laboratorio, un puntero a función: se sabe a cuál apunta, no en qué dirección está su código
    if (v.sinDireccion) return ' <span class="ptr">→ la función ' + esc(v.funcion) + "</span>";
    if (v.clase !== "puntero" || !v.valor) return "";
    const d = destino(v.valor, sitios, v.tam_destino);
    if (!d || d.fuera) {
      if (v.archivo) return ' <span class="ptr' + (v.archivo.cerrado ? " mal" : "") + '">→ el archivo ' + esc(v.archivo.nombre) + (v.archivo.cerrado ? " (cerrado)" : "") + "</span>";
      if (v.funcion !== undefined) return ' <span class="ptr">→ la función ' + esc(v.funcion) + (v.seccion ? " (en " + esc(v.seccion) + ")" : "") + "</span>";
      if (v.cadena !== undefined) return ' <span class="ptr">→ "' + esc(v.cadena) + '"' + (v.zona ? " (solo lectura" + (v.seccion ? ", en " + esc(v.seccion) : "") + ")" : "") + "</span>";
      return ' <span class="ptr mal">→ ¿?</span>';
    }
    // al principio de un bloque del montón: «bloque 3», no «bloque 3[0]»
    const nombre = d.monton ? d.nombre.replace(/^(bloque \d+)\[0\]$/, "$1") : d.nombre;
    return ' <span class="ptr' + (d.monton ? " mon" : "") + (d.libre ? " mal" : "") + '">→ ' + esc(nombre) + (d.libre ? " (liberado)" : "") + "</span>";
  }

  // una variable aún no declarada: la línea de su declaración no se ha ejecutado todavía en
  // este marco. Sus bytes son restos de antes. Se calcula de una vez, recorriendo la traza:
  // queda declarada cuando su marco pasa de su línea a la siguiente (sin meterse en una llamada).
  // cuántos marcos de arriba son llamadas nuevas en el paso k (una vuelta y una llamada a la vez
  // dejan la pila del mismo tamaño, y el marco nuevo puede ocupar el sitio del que se fue)
  const nuevosMarcos = k => k > 0 ? Math.max(0, pasos[k].pila.length - (pasos[k - 1].pila.length - (pasos[k].vuelve ? 1 : 0))) : 0;
  const declaradas = pasos.map(() => new Set());
  pasos.forEach((p, k) => {
    const prev = k > 0 ? pasos[k - 1] : null;
    p.pila.forEach((m, n) => m.variables.forEach(v => {
      const clave = m.marco + "/" + m.funcion + "/" + v.nombre;
      if (v.argumento) { declaradas[k].add(clave); return; }
      // una declaración sin valor inicial no genera código, y gdb no para en su línea: queda
      // declarada en cuanto la flecha la deja atrás
      if (!prev) { if (v.linea < m.linea) declaradas[k].add(clave); return; }
      if (n < nuevosMarcos(k)) { if (n === 0 && v.linea < m.linea) declaradas[k].add(clave); return; }
      const mp = prev.pila.find(f => f.marco === m.marco && f.funcion === m.funcion);
      if (!mp || !mp.variables.some(w => w.nombre === v.nombre)) return;
      const ejecutada = (mp.linea === v.linea || (mp.linea < v.linea && m.linea > v.linea)) && n === 0 && (prev.pila[0] === mp || p.vuelve);
      if (declaradas[k - 1].has(clave) || ejecutada) declaradas[k].add(clave);
    }));
  });
  const sinDeclarar = (k, m, v) => k >= 0 && !declaradas[k].has(m.marco + "/" + m.funcion + "/" + v.nombre);
  // un bloque está perdido (una fuga) si en este paso no lo señala nadie y ya no lo vuelve a
  // señalar nadie ni se libera hasta el final. Un bloque sin puntero durante un paso, porque su
  // dirección viaja en un return, no está perdido: en el paso siguiente alguien la guarda
  let alcPorPaso = null;
  function perdidoEn(k, dir) {
    if (!alcPorPaso) alcPorPaso = pasos.map((p, j) => alcanzables(p, j));
    if (k < 0 || k >= pasos.length) return false;
    for (let j = k; j < pasos.length; j++) {
      const b = (pasos[j].monton || []).find(x => x.dir === dir);
      if (!b || !b.vivo || alcPorPaso[j].has(dir)) return false;
    }
    return true;
  }

  function pintaCodigo(linea, clase) {
    q(".tc-codigo").innerHTML = lineas.map((l, n) => {
      const act = n + 1 === linea;
      const msj = lineasMensaje[n + 1];
      const cl = act ? " " + (clase || "activa") : msj ? (msj === "error" ? " error" : " aviso") : "";
      return '<span class="ln' + cl + '"><span class="fl">' + (act ? "▶" : msj ? "!" : "") + '</span><span class="no">' + (n + 1) + "</span><span>" + (colorea(l) || " ") + "</span></span>";
    }).join("");
    const a = q(".tc-codigo .ln.activa, .tc-codigo .ln.error");
    if (a) { const c = q(".tc-codigo"); c.scrollLeft = 0; }
  }

  // lo que lee el programa de su entrada (lo que «escribe el usuario»): una línea por cada línea del
  // programa que lee (scanf, fgets…), en el paso en el que esa línea ya se ha ejecutado
  const leeEn = {};
  if (D.entrada && compila) {
    const ls = D.entrada.match(/[^\n]*\n|[^\n]+$/g) || [];
    for (let i = 1, j = 0; i < pasos.length && j < ls.length; i++)
      if (/\b(scanf|fgets|getchar|getline|fgetc|getc)\s*\(/.test(lineas[pasos[i - 1].linea - 1] || "")) leeEn[i] = ls[j++];
  }

  function pintaTerminal(hasta, fin) {
    let h = '<span class="prompt">$ </span>' + esc(D.compilacion.orden) + "\n";
    mensajes.forEach(m => { h += '<span class="' + (/: error|undefined reference|multiple definition/.test(m) ? "err" : /: warning|: note/.test(m) ? "avi" : "") + '">' + esc(m) + "</span>\n"; });
    if (!compila) { q(".tc-term").innerHTML = h + '<span class="fin">(no se ha creado el programa)</span>'; return; }
    h += '<span class="prompt">$ </span>./programa\n';
    // lo que escribe el programa, paso a paso, con lo que teclea el usuario donde lo lee
    let escrito = "";
    for (let i = 0; i < hasta; i++) {
      if (leeEn[i]) h += '<span class="lee">' + esc(leeEn[i]) + "</span>";
      const e = pasos[i].escribe || "";
      escrito += e;
      h += i === hasta - 1 && e ? '<span class="nuevo">' + esc(e) + "</span>" : esc(e);
    }
    if (fin) {
      const resto = D.ejecucion.salida.slice(escrito.length);
      h += esc(resto);
      if (!h.endsWith("\n")) h += "\n";
      h += '<span class="fin">' + (D.noSoportado ? "(el laboratorio se para aquí: todavía no sabe hacer " + esc(D.noSoportado.que) + ")" :
        D.cortado ? "(el laboratorio se para aquí: el programa podría seguir)" :
        D.senal ? "(el programa se para: " + esc(D.senal.senal) + ")" : "(el programa termina con el código " + D.ejecucion.codigo_salida + ")") + "</span>";
    }
    q(".tc-term").innerHTML = h;
  }

  // un FILE * abierto: por dónde va en el archivo y lo que espera en su búfer, para escribir o para leer
  const visible = t => t.replace(/\n/g, "↵\n").replace(/\n$/, "");
  const bufer = b => typeof b === "object" ? (b.bytes.length / 2) + " bytes: " + (b.bytes.match(/../g) || []).join(" ") : '"' + visible(b) + '"';
  const largo = b => !b ? 0 : typeof b === "object" ? b.bytes.length / 2 : new TextEncoder().encode(b).length;
  function filasArchivo(f, fa) {
    const fila = (et, tx, cambia) => '<div' + (cambia ? ' class="cambia"' : "") + '><span class="et">' + et + '</span><span class="tx">' + tx + "</span></div>";
    const iguales = fa && !fa.cerrado && fa.nombre === f.nombre;
    let h = '<div class="tc-arch">';
    if (f.fd !== undefined) h += fila("descriptor", String(f.fd), false);
    if (f.posicion !== undefined) h += fila("posición en el disco", f.posicion + (f.posicion === 1 ? " byte" : " bytes"), iguales && fa.posicion !== f.posicion);
    const igual = (x, y) => JSON.stringify(x) === JSON.stringify(y);
    h += fila("búfer, por escribir", f.escribir ? esc(bufer(f.escribir)) : "vacío", iguales && !igual(fa.escribir, f.escribir));
    if (f.leer) h += fila("búfer, por leer", esc(bufer(f.leer)), iguales && !igual(fa.leer, f.leer));
    else if (iguales && fa.leer) h += fila("búfer, por leer", "vacío", true);
    if (f.fin) h += fila("final", "ya ha llegado al final del archivo", iguales && !fa.fin);
    return h + "</div>";
  }

  // los archivos de la carpeta del programa: lo que hay de verdad en el disco
  const conArchivos = compila && (pasos.some(p => p.archivos) || (D.archivos_al_final || []).length);
  function pintaDisco(paso, antes, fin) {
    const caja = q(".tc-caja-disco");
    caja.hidden = !conArchivos;
    if (!conArchivos) return;
    const lista = fin ? (D.archivos_al_final || []) : (paso.archivos || []);
    const previos = {};
    ((fin ? pasos[pasos.length - 1].archivos : antes && antes.archivos) || []).forEach(a => { previos[a.nombre] = a; });
    if (!lista.length) { q(".tc-disco").innerHTML = '<p class="vacio">La carpeta del programa no tiene ningún archivo.</p>'; return; }
    q(".tc-disco").innerHTML = lista.map(a => {
      const ant = previos[a.nombre];
      let cuerpo;
      if (a.texto === undefined) cuerpo = esc((a.bytes.match(/.{1,16}/g) || []).map(f => f.match(/../g).join(" ")).join("\n")) + (a.tam > 256 ? "\n…" : "");
      else if (ant && ant.texto !== undefined && a.texto.startsWith(ant.texto) && a.texto !== ant.texto) cuerpo = esc(ant.texto) + '<span class="nuevo">' + esc(a.texto.slice(ant.texto.length)) + "</span>";
      else if (ant && ant.texto !== a.texto || !ant && antes) cuerpo = '<span class="nuevo">' + esc(a.texto) + "</span>";
      else cuerpo = esc(a.texto);
      return '<div><div class="arch-cab"><span>' + esc(a.nombre) + '</span><span class="tam">' + a.tam + (a.tam === 1 ? " byte" : " bytes") + (a.texto === undefined ? " · binario" : "") + "</span></div><pre>" + (a.tam ? cuerpo : '<span class="vacio">(vacío)</span>') + "</pre></div>";
    }).join("");
  }

  // un array: una fila por elemento, con su índice, su valor, su dirección y sus bytes
  const elementos = v => v.clase === "array" && v.elementos && v.elementos.length && v.elementos.length <= 32 && !(v.texto !== undefined && v.elementos[0].clase === "char" && v.elementos.length > 12);
  function filasElementos(v, antesV, gris, sitios) {
    let h = '<div class="tc-elems">';
    v.elementos.forEach((e, j) => {
      const ea = antesV && antesV.elementos ? antesV.elementos[j] : null;
      const cl = gris ? "" : ea && ea.bytes !== e.bytes ? " cambia" : "";
      h += '<div class="tc-el' + cl + '"><span class="ix">[' + j + ']</span><span class="vl">' + (gris ? "" : esc(e.clase === "struct" ? conTexto(e) : texto(e)) + flecha(e, sitios)) +
        '</span><span class="dir">' + hex(e.dir) + '</span><span class="bytes">' + bytesHtml(e.bytes, 8) + "</span></div>";
    });
    return h + "</div>";
  }

  // un struct o una union: una fila por campo, con su desplazamiento y sus bytes. En un struct, los
  // huecos entre campos (y al final) son relleno: bytes que no son de ningún campo
  const campos = v => (v.clase === "struct" || v.clase === "union") && v.campos && v.campos.length > 0 && v.campos.length <= 24;
  function filasCampos(v, antesV, gris, sitios) {
    const todos = (v.bytes || "").match(/../g) || [];
    const relleno = (desde, n) => '<div class="tc-el relleno"><span class="ix">relleno</span><span class="vl">' + n + (n === 1 ? " byte" : " bytes") +
      '</span><span class="off">+' + desde + '</span><span class="bytes">' + bytesHtml(todos.slice(desde, desde + n).join(""), 16) + "</span></div>";
    let h = '<div class="tc-elems tc-campos">', fin = 0;
    v.campos.forEach((c, j) => {
      if (v.clase === "struct" && c.desplazamiento > fin) h += relleno(fin, c.desplazamiento - fin);
      const ca = antesV && antesV.campos ? antesV.campos[j] : null;
      const cl = gris ? "" : ca && ca.bytes !== c.bytes ? " cambia" : "";
      h += '<div class="tc-el' + cl + '"><span class="ix">.' + esc(c.nombre) + '</span><span class="vl">' + (gris ? "" : esc(texto(c)) + flecha(c, sitios)) +
        '</span><span class="off">+' + c.desplazamiento + '</span><span class="bytes">' + bytesHtml(c.bytes, 16) + "</span></div>";
      fin = Math.max(fin, c.desplazamiento + c.tam);
    });
    if (v.clase === "struct" && v.tam > fin) h += relleno(fin, v.tam - fin);
    return h + "</div>";
  }

  // el texto de un bloque de char del montón, hasta su primer cero
  const textoBloque = b => {
    const bs = (b.bytes || "").match(/../g) || [], fin = bs.indexOf("00");
    try { return new TextDecoder().decode(new Uint8Array((fin < 0 ? bs : bs.slice(0, fin)).map(x => parseInt(x, 16)))); } catch (e) { return ""; }
  };
  // los bloques vivos del montón que algún puntero todavía señala: desde la pila, o desde otro
  // bloque que se pueda alcanzar. Uno vivo que no está aquí se ha perdido: es una fuga
  function alcanzables(paso, k) {
    const vivos = (paso.monton || []).filter(b => b.vivo), ptrs = [], alc = new Set();
    const recoge = v => {
      if (!v) return;
      if (v.clase === "puntero" && v.valor) ptrs.push(v.valor);
      (v.elementos || []).forEach(recoge);
      (v.campos || []).forEach(recoge);
    };
    // una variable aún no declarada guarda restos, que pueden parecer una dirección: no cuenta
    paso.pila.forEach(m => m.variables.forEach(v => { if (!sinDeclarar(k, m, v)) recoge(v); }));
    (paso.globales || []).forEach(recoge);
    for (let cambio = true; cambio;) {
      cambio = false;
      for (const b of vivos)
        if (!alc.has(b.dir) && ptrs.some(x => x >= b.dir && x < b.dir + Math.max(b.tam, 1))) {
          alc.add(b.dir); cambio = true;
          if (b.elementos) b.elementos.forEach(recoge);
          else {
            // un bloque sin tipo: cada 8 bytes alineados que parezcan una dirección cuentan como puntero
            const bs = (b.bytes || "").match(/../g) || [];
            for (let i = 0; i + 8 <= bs.length; i += 8) ptrs.push(parseInt(bs.slice(i, i + 8).reverse().join(""), 16));
          }
        }
    }
    return alc;
  }

  // el marco por dentro (capítulo 20): palabra a palabra, de la dirección más baja al rbp guardado y la vuelta
  const despDe = d => d === 0 ? "rbp" : "rbp" + (d > 0 ? "+" : "−") + Math.abs(d);
  function adonde(w, paso) {
    if (w.papel === "rbp") {
      const m = paso.pila.find(x => x.marco === w.valor);
      return m ? "el marco de " + esc(m.funcion) : "fuera del programa (quien llamó a main)";
    }
    if (w.a && w.a.biblioteca) return "la biblioteca de C (" + esc(w.a.biblioteca) + "), que llamó a main";
    return w.a ? esc(w.a.funcion) + ", a mitad de la línea " + w.a.linea : "";
  }
  function filasDentro(paso, m, mAntes) {
    const ps = m.palabras, total = ps.length * 8;
    const previas = {};
    if (mAntes && mAntes.palabras) mAntes.palabras.forEach(w => { previas[w.dir] = w.bytes; });
    let h = '<div class="tc-dentro"><div class="tit">Por dentro · ' + total + " bytes, de " + hex(ps[0].dir) + " a " + hex(ps[ps.length - 1].dir + 7) + "</div>";
    ps.forEach(w => {
      const cambia = mAntes && previas[w.dir] !== undefined && previas[w.dir] !== w.bytes && w.papel !== "canario";
      const qu = w.papel === "variables" ? esc(w.nombres.join(", ")) : w.papel === "libre" ? "sin usar" : w.papel === "canario" ? "canario" :
        w.papel === "rbp" ? "rbp guardado" : "dirección de vuelta";
      const cl = w.papel === "libre" ? " libre" : w.papel === "canario" ? " canario" : w.papel === "rbp" || w.papel === "vuelta" ? " guarda" : "";
      h += '<div class="tc-pal' + cl + (cambia ? " cambia" : "") + '"><span class="off">' + despDe(w.desp) + '</span><span class="qu">' + qu + '</span><span class="bytes">' + bytesHtml(w.bytes) + "</span>" +
        (w.papel === "rbp" || w.papel === "vuelta" ? '<span class="a">→ ' + hex(w.valor) + ": " + adonde(w, paso) + "</span>" : "") +
        (w.papel === "canario" ? '<span class="a">un 00 y 7 bytes al azar, distintos en cada ejecución</span>' : "") + "</div>";
    });
    return h + "</div>";
  }
  const BANDERAS = { 1: "P", 2: "M", 4: "A" };
  function filaCabecera(b, paso) {
    const c = b.cabecera;
    const ban = [1, 2, 4].filter(x => c.banderas & x).map(x => BANDERAS[x]);
    let h = '<div class="tc-cabecera"><span class="et">cabecera</span><span class="bytes">' + bytesHtml(c.bytes) + "</span><span>trozo de <b>" + c.trozo + " bytes</b>" +
      (ban.length ? " · " + ban.join(" ") : "") + "</span>";
    if (!b.vivo && c.sig_libre !== undefined) {
      const k = (paso.monton || []).findIndex(x => x.dir === c.sig_libre);
      h += '<span>en la tcache · siguiente libre: ' + (c.sig_libre === 0 ? "ninguno" : k >= 0 ? "bloque " + (k + 1) : hex(c.sig_libre)) + "</span>";
    }
    return h + "</div>";
  }

  function pintaMemoria(paso, antes, kPaso) {
    const mem = q(".tc-mem");
    if (!paso) { mem.innerHTML = '<p class="tc-vacio">Sin programa, no hay memoria que mirar.</p>'; return; }
    const sitios = mapa(paso);
    const previa = {};
    if (antes) antes.pila.forEach(m => m.variables.forEach(v => { previa[m.marco + "/" + v.nombre] = v; }));
    let h = "";
    if ((paso.globales || []).length) {
      // las globales y las static: fuera de la pila, en una sección del ejecutable (.data, .bss, .rodata)
      const previas = {};
      if (antes) (antes.globales || []).forEach(v => { previas[(v.funcion || "") + "/" + v.nombre] = v; });
      h += '<p class="tc-sec">Fuera de la pila · globales y static</p><div class="tc-glob"><div class="tc-glob-cab"><span>todo el programa</span><span>' +
        lista([...new Set(paso.globales.map(v => v.seccion).filter(Boolean))]) + "</span></div>";
      paso.globales.forEach(v => {
        const antesV = previas[(v.funcion || "") + "/" + v.nombre];
        const cambia = antesV && antesV.bytes !== v.bytes;
        h += '<div class="tc-var' + (cambia && !(elementos(v) || campos(v)) ? " cambia" : "") + '"><div class="l1"><span class="ty">' + esc(nombreTipo(v.tipo)) + '</span><span class="nm">' + esc(v.nombre) + "</span>" +
          '<span class="vl">' + (campos(v) || elementos(v) && campos(v.elementos[0]) ? "" : "= " + esc(texto(v)) + flecha(v, sitios)) + "</span>" +
          (v.funcion ? '<span class="nota">static de ' + esc(v.funcion) + "</span>" : "") + "</div>" +
          '<div class="l2"><span>' + hex(v.dir) + " · " + v.tam + (v.tam === 1 ? " byte" : " bytes") + "</span>" + (v.seccion ? '<span class="secc">' + esc(v.seccion) + "</span>" : "") +
          (elementos(v) || campos(v) ? "" : '<span class="bytes">' + bytesHtml(v.bytes) + "</span>") +
          (exacto(v) ? '<span class="exacto">exactamente ' + esc(exacto(v)) + "</span>" : "") +
          (C.bits && ["entero", "char"].includes(v.clase) && v.bytes ? '<span class="bits"><span class="et">bits</span>' + bitsDe(v.bytes).join(" ") + "</span>" : "") + "</div>" +
          (elementos(v) ? filasElementos(v, antesV, false, sitios) : campos(v) ? filasCampos(v, antesV, false, sitios) : "") + "</div>";
      });
      h += "</div>";
    }
    h += '<p class="tc-sec">Pila</p>';
    paso.pila.forEach((m, i) => {
      h += '<div class="tc-marco' + (i ? " viejo" : "") + '"><div class="tc-marco-cab"><span>' + esc(m.funcion) + "</span><span>" + (i ? "esperando en la línea " + m.linea : "línea " + m.linea) + "</span></div>";
      if (!m.variables.length) h += '<div class="tc-var"><span class="tc-vacio">sin variables</span></div>';
      m.variables.forEach(v => {
        const antesV = i < nuevosMarcos(kPaso) ? undefined : previa[m.marco + "/" + v.nombre];
        const noDeclarada = sinDeclarar(kPaso, m, v);
        const cambia = antesV && antesV.bytes !== v.bytes;
        const nueva = antes && !antesV;
        const cl = noDeclarada ? " antes" : cambia ? (elementos(v) || campos(v) ? "" : " cambia") : nueva ? " nueva" : "";
        h += '<div class="tc-var' + cl + '"><div class="l1"><span class="ty">' + esc(nombreTipo(v.tipo)) + '</span><span class="nm">' + esc(v.nombre) + "</span>" +
          '<span class="vl">' + (noDeclarada || campos(v) || elementos(v) && campos(v.elementos[0]) ? "" : "= " + esc(texto(v)) + flecha(v, sitios)) + "</span>" +
          (noDeclarada ? '<span class="nota">aún no declarada</span>' : "") + "</div>" +
          '<div class="l2"><span>' + hex(v.dir) + " · " + v.tam + (v.tam === 1 ? " byte" : " bytes") + '</span>' +
          (elementos(v) || campos(v) ? "" : '<span class="bytes">' + bytesHtml(v.bytes) + "</span>") +
          (!noDeclarada && exacto(v) ? '<span class="exacto">exactamente ' + esc(exacto(v)) + "</span>" : "") +
          (C.bits && !noDeclarada && ["entero", "char"].includes(v.clase) && v.bytes ? '<span class="bits"><span class="et">bits</span>' + bitsDe(v.bytes).join(" ") + "</span>" : "") + "</div>" +
          (elementos(v) ? filasElementos(v, antesV, noDeclarada, sitios) : campos(v) ? filasCampos(v, antesV, noDeclarada, sitios) : "") +
          (v.archivo && !v.archivo.cerrado && !noDeclarada ? filasArchivo(v.archivo, antesV && antesV.archivo) : "") + "</div>";
      });
      if (m.palabras) h += filasDentro(paso, m, i < nuevosMarcos(kPaso) ? null : antes && antes.pila.find(x => x.marco === m.marco && x.funcion === m.funcion));
      h += "</div>";
    });
    const bloques = paso.monton || [];
    if (bloques.length || (antes && (antes.monton || []).length)) {
      h += '<p class="tc-sec">Montón</p>';
      const viejos = new Set((antes && antes.monton || []).map(b => b.dir));

      bloques.forEach((b, i) => {
        const perdido = b.vivo && perdidoEn(kPaso, b.dir);
        // las variables de la pila (ya declaradas) que guardan la dirección del bloque
        const suyos = [];
        if (b.vivo) paso.pila.forEach(m => m.variables.forEach(v => { if (v.clase === "puntero" && v.valor === b.dir && !sinDeclarar(kPaso, m, v) && !suyos.includes(v.nombre)) suyos.push(v.nombre); }));
        if (b.vivo) (paso.globales || []).forEach(v => { if (v.clase === "puntero" && v.valor === b.dir && !suyos.includes(v.nombre)) suyos.push(v.nombre); });
        h += '<div class="tc-bloque' + (b.vivo ? "" : " libre") + (perdido ? " perdido" : "") + (!viejos.has(b.dir) ? " nuevo" : "") + '"><div class="tc-bloque-cab"><span>bloque ' + (i + 1) + " · " + hex(b.dir) + "</span><span>" +
          b.tam + " bytes" + (b.vivo ? "" : " · liberado") + (perdido ? " · perdido" : "") + (suyos.length ? " · ← " + esc(suyos.join(", ")) : "") + "</span></div>";
        if (b.cabecera) h += filaCabecera(b, paso);
        if (b.vivo) {
          // un bloque de char: su texto, hasta el primer cero, y sus bytes
          if (b.elementos && b.elementos.length && b.elementos[0].clase === "char") {
            const ba = antes && (antes.monton || []).find(x => x.dir === b.dir && x.vivo);
            h += '<div class="tc-var' + (ba && ba.bytes !== b.bytes ? " cambia" : "") + '"><div class="l1"><span class="ty">' + esc(nombreTipo(b.tipo)) + " [" + b.elementos.length + ']</span><span class="vl">= ' + esc('"' + textoBloque(b) + '"') +
              '</span></div><div class="l2"><span class="bytes">' + bytesHtml(b.bytes, 24) + "</span></div></div>";
          }
          else if (b.elementos && b.elementos.length) {
            // como un array de la pila: una fila por elemento; un solo struct, campo a campo
            const ba = antes && (antes.monton || []).find(x => x.dir === b.dir && x.vivo);
            const uno = b.elementos.length === 1 && campos(b.elementos[0]);
            h += '<div class="tc-var"><div class="l1"><span class="ty">' + esc(nombreTipo(b.tipo)) + (uno ? "" : " [" + b.elementos.length + "]") + "</span></div>" +
              (uno ? filasCampos(b.elementos[0], ba && ba.elementos ? ba.elementos[0] : undefined, false, sitios) : filasElementos(b, ba, false, sitios)) + "</div>";
          }
          else h += '<div class="tc-var"><div class="l2"><span class="bytes">' + bytesHtml(b.bytes, 24) + "</span></div></div>";
        }
        h += "</div>";
      });
    }
    mem.innerHTML = h;
    q(".tc-mem-tam").textContent = ((paso.globales || []).length ? paso.globales.length + ((paso.globales.length === 1) ? " global · " : " globales · ") : "") + paso.pila.length + (paso.pila.length === 1 ? " marco" : " marcos") + (bloques.filter(b => b.vivo).length ? " · " + bloques.filter(b => b.vivo).length + " en el montón" : "");
  }

  // ── la narración: lo que ha cambiado desde el paso anterior ──
  const lista = xs => xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + " y " + xs[xs.length - 1];
  const cod = s => "<code>" + esc(s) + "</code>";
  // lo que hace una línea de control (if, while, for, switch, break…): adónde lleva la flecha
  function parentesis(t) {
    const i = t.indexOf("(");
    if (i < 0) return "";
    let nivel = 0;
    for (let k = i; k < t.length; k++) {
      // lo que va entre comillas ('(' o ")") no abre ni cierra nada
      if (t[k] === "'" || t[k] === '"') {
        const q = t[k];
        for (k++; k < t.length && t[k] !== q; k++) if (t[k] === "\\") k++;
        continue;
      }
      if (t[k] === "(") nivel++;
      else if (t[k] === ")" && --nivel === 0) return t.slice(i + 1, k);
    }
    return "";
  }
  function control(desde, hasta, llamada) {
    if (llamada) return "";
    const t = (lineas[desde - 1] || "").trim();
    const sigue = hasta === desde + 1, va = "la línea " + hasta;
    let m;
    if ((m = t.match(/^(?:\}\s*)?(?:else\s+)?if\s*\(/))) {
      const c = cod(parentesis(t));
      return "la condición " + c + (sigue ? " se cumple, y entra en su bloque." : " no se cumple: la flecha salta a " + va + ".");
    }
    if (/^(?:\}\s*)?while\s*\(.*\)\s*;\s*$/.test(t)) {
      const c = cod(parentesis(t));
      return "la condición " + c + (hasta < desde ? " se cumple, y el bucle vuelve a empezar en " + va + "." : " no se cumple: el bucle termina.");
    }
    if (/^while\s*\(/.test(t)) {
      const c = cod(parentesis(t));
      return "la condición " + c + (sigue ? " se cumple: una vuelta más." : " no se cumple: el bucle termina y la flecha salta a " + va + ".");
    }
    if (/^for\s*\(/.test(t)) {
      const c = cod((parentesis(t).split(";")[1] || "").trim());
      return "la condición " + c + (sigue ? " se cumple: una vuelta más." : " no se cumple: el bucle termina y la flecha salta a " + va + ".");
    }
    if (/^switch\s*\(/.test(t)) return cod("switch") + " mira cuánto vale " + cod(parentesis(t)) + " y salta a " + va + ".";
    if (/^break\s*;/.test(t)) return cod("break") + " sale del bloque: la flecha salta a " + va + ".";
    if (/^continue\s*;/.test(t)) return cod("continue") + " se salta el resto de la vuelta.";
    if (/^(?:\}\s*)?else\b/.test(t) && sigue) return "";
    return "";
  }

  // la línea del programa donde se para: si la señal llega dentro de la biblioteca de C, la última del programa
  const lineaSenal = () => D.senal.linea || (pasos.length ? pasos[pasos.length - 1].linea : "?");

  // el montón por dentro (capítulo 20): la cabecera de un bloque nuevo y la tcache al liberarlo
  function cabeceraNueva(p, dir, a) {
    const b = (p.monton || []).find(x => x.dir === dir && x.vivo);
    if (!b || !b.cabecera) return "";
    const c = b.cabecera, viejo = (a.monton || []).find(x => x.dir === dir && !x.vivo);
    return (viejo && viejo.cabecera && viejo.cabecera.sig_libre !== undefined ? " Lo saca de la <b>tcache</b>: es el primero de su lista de trozos libres de " + c.trozo + " bytes." : "") +
      " Delante, en los 8 bytes de su <b>cabecera</b>, glibc apunta el tamaño del trozo entero, " + c.trozo + " bytes" +
      (c.banderas & 2 ? ", más la bandera M, porque este trozo no sale del montón: se lo ha pedido al sistema con " + cod("mmap") :
        c.banderas & 1 ? ", más la bandera P (el trozo de antes está en uso)" : "") + ": " + cod("0x" + (c.trozo + c.banderas).toString(16)) + ".";
  }
  function libreDentro(p, dir, a) {
    const b = (p.monton || []).find(x => x.dir === dir && !x.vivo), ba = (a.monton || []).find(x => x.dir === dir);
    if (!b || !ba || !ba.cabecera) return "";
    if (!b.cabecera) return " Como venía de " + cod("mmap") + ", se devuelve entero al sistema: esa memoria ya no es del programa.";
    if (b.cabecera.sig_libre === undefined) return "";
    const k = (p.monton || []).findIndex(x => x.dir === b.cabecera.sig_libre);
    return " No vuelve al sistema: glibc lo guarda en la <b>tcache</b>, su lista de trozos libres de " + b.cabecera.trozo + " bytes, y escribe en sus primeros 8 bytes, cifrada, la dirección del siguiente libre: " +
      (b.cabecera.sig_libre === 0 ? "no hay ninguno, es el único de la lista." : k >= 0 ? "el bloque " + (k + 1) + ", que se liberó antes." : cod(hex(b.cabecera.sig_libre)) + ".");
  }

  // el primer ret de un marco por dentro: solo ahí se dice que los bytes del marco no se borran
  const primerRet = pasos.findIndex((p, k) => k > 0 && p.vuelve && pasos[k - 1].pila[0].palabras);

  function narra(i) {
    if (!compila && enlazador && !mensajes.some(m => /^programa\.c:\d+:\d+: error/.test(m))) {
      // GCC ha traducido el programa, pero el enlazador no puede montar el ejecutable
      const falta = [...new Set(mensajes.map(m => (m.match(/undefined reference to `([^']+)'/) || [])[1]).filter(Boolean))];
      const doble = [...new Set(mensajes.map(m => (m.match(/multiple definition of `([^']+)'/) || [])[1]).filter(Boolean))];
      const donde = Object.keys(lineasMensaje).filter(l => lineasMensaje[l] === "error").map(Number);
      return "GCC ha traducido el programa a código máquina sin ningún error. El fallo llega al final, al montar el ejecutable: el <b>enlazador</b> (" + cod("ld") + ") " +
        (falta.length ? "busca " + lista(falta.map(cod)) + " y no " + (falta.length === 1 ? "la" : "las") + " encuentra en ninguna parte: ni en este programa ni en la biblioteca de C. " +
          (donde.length ? "La línea " + lista(donde.map(String)) + " " + (falta.length === 1 ? "la" : "las") + " llama, pero solo hay una declaración, que promete que existe; nadie " + (falta.length === 1 ? "la" : "las") + " define. " : "")
          : doble.length ? "encuentra " + lista(doble.map(cod)) + " definida dos veces, y no sabe con cuál quedarse. " : "no puede terminar. ") +
        "Sin ejecutable no hay programa que ejecutar.";
    }
    if (!compila) {
      const errores = mensajes.filter(m => /: error/.test(m)).length;
      return "GCC no ha podido traducir el programa: " + (errores === 1 ? "hay un error" : "hay " + errores + " errores") +
        ". Sin traducción no hay programa que ejecutar: la terminal enseña qué ha encontrado y en qué línea.";
    }
    if (i === pasos.length) {
      if (D.noSoportado) return "Hasta aquí llega el laboratorio: " + (D.noSoportado.linea ? "en la línea " + D.noSoportado.linea + " " : "") + "el programa usa " + esc(D.noSoportado.que) +
        ", que el intérprete todavía no sabe hacer. No se inventa lo que pasaría: para verlo entero, ejecútalo con GCC en la nube o en tu ordenador.";
      if (D.hondo) return "Con " + D.hondo + " llamadas una encima de otra, el laboratorio no puede apilar más, y se para aquí. El programa de verdad tiene sitio para muchas más; si nunca dejan de apilarse, su pila se llena y el sistema lo para con la señal " + cod("SIGSEGV") + " (capítulo 5).";
      if (D.cortado) return "El laboratorio se para a los " + pasos.length + " pasos, como el visualizador de los capítulos: el programa podría seguir, pero ya no se cuenta.";
      if (D.senal && /stack smashing detected/.test(D.ejecucion.salida || ""))
        return "Al salir de " + cod(pasos[pasos.length - 1].pila[0].funcion) + ", el programa comprueba el <b>canario</b> que GCC puso detrás de sus variables, y no es el mismo: alguien ha escrito donde no debía. Escribe " + cod("*** stack smashing detected ***") + " y se aborta a sí mismo con la señal " + cod(D.senal.senal) + ".";
      const glibc = D.senal && /^((?:free|malloc|realloc|calloc)\(\): [^\n]*)$/m.exec(D.ejecucion.salida || "");
      if (glibc) return "Línea " + lineaSenal() + ": la biblioteca de C comprueba sus listas de bloques libres y encuentra un error: escribe " + cod(glibc[1]) +
        " y para el programa con la señal " + cod(D.senal.senal) + (SENALES[D.senal.senal] || ".") + " No llega al final de main.";
      if (D.senal) return "El programa se para en la línea " + lineaSenal() + ": el sistema le manda la señal " + cod(D.senal.senal) +
        (SENALES[D.senal.senal] || ".") + " No llega al final de main.";
      const conVariables = pasos.length && pasos[pasos.length - 1].pila.some(m => m.variables.length);
      const quedan = pasos.length ? (pasos[pasos.length - 1].monton || []).filter(b => b.vivo).length : 0;
      return "main ha terminado: devuelve " + cod(String(D.ejecucion.codigo_salida)) + ", y ese es el <b>código de salida</b> del programa. Su marco desaparece de la pila" + (conVariables ? ", y con él todas sus variables." : ".") +
        (quedan ? " " + (quedan === 1 ? "El bloque del montón que nadie liberó lo recupera" : "Los " + quedan + " bloques del montón que nadie liberó los recupera") + " el sistema, que se queda con toda la memoria del programa al acabar." : "");
    }
    const p = pasos[i], a = i ? pasos[i - 1] : null;
    const partes = [];
    if (!a) {
      const vs = p.pila[0].variables.map(v => cod(v.nombre));
      partes.push("El programa empieza por " + cod("main") + ". Su <b>marco</b> ya está en la pila" +
        (vs.length ? ", con sitio para " + lista(vs) + ". Lo que hay ahora en esos bytes es lo que había antes en la memoria: todavía no son valores del programa." : ", sin variables."));
      if (p.pila[0].palabras) partes.push("Al final del marco, en las direcciones más altas, hay dos palabras más que no son variables: el <b>rbp guardado</b> y la <b>dirección de vuelta</b> de quien llamó a " + cod("main") + ", que es la biblioteca de C.");
      const gs = p.globales || [];
      if (gs.length) partes.push("Fuera de la pila ya están, desde que se cargó el programa, " +
        lista(gs.map(v => cod(v.nombre + " = " + conTexto(v)) + (v.funcion ? " (la " + cod("static") + " de " + cod(v.funcion) + ")" : "") + (v.seccion ? " en " + cod(v.seccion) : ""))) +
        ". No esperan a su línea: existen, con su valor, durante todo el programa.");
    } else {
      const sitios = mapa(p);
      if (p.vuelve) partes.push(cod(p.vuelve.funcion) + " termina" + (p.vuelve.valor ? " y devuelve " + cod(texto(p.vuelve.valor)) : "") + ": su marco desaparece de la pila.");
      if (p.vuelve && a.pila[0].palabras && a.pila[0].funcion === p.vuelve.funcion) {
        const ws = a.pila[0].palabras, v = ws.find(w => w.papel === "vuelta"), r = ws.find(w => w.papel === "rbp");
        if (v && r) partes.push("Con " + cod("ret") + ", el procesador recoge la dirección de vuelta, " + cod(hex(v.valor)) + ", y sigue en " + adonde(v, a) +
          "; " + cod("rbp") + " recupera el valor que se guardó, " + cod(hex(r.valor)) + ", y vuelve a señalar " + adonde(r, a) + "." +
          (i === primerRet ? " Los bytes del marco que se va no se borran: se quedan en la memoria hasta que otra llamada los pise." : ""));
      }
      const nuevos = nuevosMarcos(i);
      for (let n = nuevos - 1; n >= 0; n--) {
        const m = p.pila[n], abajo = p.pila[n + 1];
        const args = m.variables.filter(v => v.argumento).map(v => cod(v.nombre + " = " + conTexto(v)) + aQue(v, sitios));
        const otraVez = p.vuelve && p.vuelve.funcion === m.funcion;
        if (m.desde && abajo) {
          // la llama una función de la biblioteca de C (qsort, bsearch…): su nombre, como se escribe en
          // la línea de quien la llamó (glibc la llama por dentro qsort_r)
          const usadas = (lineas[abajo.linea - 1] || "").match(/\b\w+(?=\s*\()/g) || [];
          const lib = usadas.find(u => m.desde === u || m.desde.startsWith(u + "_") || m.desde.endsWith("_" + u)) || m.desde;
          const yaEstaba = a.pila[0].funcion === m.funcion && a.pila[0].marco === m.marco || p.vuelve && p.vuelve.funcion === m.funcion;
          partes.push(cod(lib) + (yaEstaba ? " vuelve a llamar a " : " llama a ") + cod(m.funcion) + (args.length ? " con " + lista(args) : "") +
            ": encima del marco de " + cod(abajo.funcion) + " aparece uno nuevo, el suyo" +
            (yaEstaba ? "." : ". Entre los dos están los marcos de " + cod(lib) + ", que no se ven: son de la biblioteca de C."));
          continue;
        }
        partes.push("Se llama " + (otraVez ? "otra vez " : "") + "a " + cod(m.funcion) + (args.length ? " con " + lista(args) : "") +
          (abajo ? ": encima del marco de " + cod(abajo.funcion) + " aparece uno nuevo, el suyo" : "") +
          (otraVez && a.pila[0].marco === m.marco ? ", en el mismo sitio que ocupaba el anterior." : "."));
        if (m.palabras && abajo) {
          const v = m.palabras.find(w => w.papel === "vuelta"), r = m.palabras.find(w => w.papel === "rbp"), c = m.palabras.some(w => w.papel === "canario");
          partes.push("La instrucción " + cod("call") + " deja en la pila la <b>dirección de vuelta</b>, " + cod(hex(v.valor)) + " (" + adonde(v, p) + "), y al entrar, " + cod(m.funcion) +
            " pone a su lado el <b>rbp</b> de " + cod(abajo.funcion) + ", " + cod(hex(r.valor)) + ". Son las dos últimas palabras de su marco, las de direcciones más altas" +
            (c ? "; justo antes, GCC ha puesto un <b>canario</b>." : ".") + " Su " + cod("rbp") + " vale " + cod(hex(m.marco)) + ": " + (abajo.marco - m.marco) + " bytes por debajo del de " + cod(abajo.funcion) + ", porque la pila crece hacia las direcciones bajas.");
        }
      }
      for (const e of p.eventos || []) {
        if (e.tipo === "malloc" || e.tipo === "calloc") {
          // ¿la misma dirección de un bloque que ya se había liberado? El montón aprovecha el sitio
          const viejo = (a.monton || []).find(b => b.dir === e.dir && !b.vivo);
          const guardan = [];
          a.pila.forEach(m => m.variables.forEach(v => { if (v.clase === "puntero" && v.valor === e.dir) guardan.push(cod(v.nombre)); }));
          partes.push(cod(e.tipo) + " reserva " + e.tam + " bytes en el <b>montón</b> y devuelve su dirección, " + cod(hex(e.dir)) + "." +
            (e.tipo === "calloc" ? " Además los pone todos a 0." : "") + cabeceraNueva(p, e.dir, a) +
            (viejo ? " Es la misma dirección del bloque que se liberó antes: el montón aprovecha el sitio." +
              (guardan.length ? " " + lista(guardan) + " todavía la " + (guardan.length === 1 ? "guarda" : "guardan") + ", así que ahora señala" + (guardan.length === 1 ? "" : "n") + " el bloque nuevo, sin que nadie lo haya pedido." : "") : ""));
        }
        if (e.tipo === "realloc") {
          const viejos = [];
          if (e.antes && e.antes !== e.dir) p.pila.forEach(m => m.variables.forEach(v => { if (v.clase === "puntero" && v.valor === e.antes) viejos.push(cod(v.nombre)); }));
          partes.push(cod("realloc") + " cambia el bloque a " + e.tam + " bytes" +
            (e.antes && e.antes !== e.dir ? ": no cabía donde estaba. Reserva otro en " + cod(hex(e.dir)) + ", copia lo que había y libera el viejo." +
              (viejos.length ? " " + lista(viejos) + (viejos.length === 1 ? " todavía guarda" : " todavía guardan") + " la dirección vieja: apunta" + (viejos.length === 1 ? "" : "n") + " a un bloque liberado." : "")
              : ": cabe donde estaba, y el bloque no se mueve."));
        }
        if (e.tipo === "fopen") {
          const modo = e.modo || "";
          const para = /^r/.test(modo) ? "para leer" : /^w/.test(modo) ? "para escribir: si no existía, lo crea, y si existía, lo deja vacío" : /^a/.test(modo) ? "para añadir al final de lo que ya tenga" : "";
          partes.push(e.dir
            ? cod("fopen") + " abre " + cod(e.nombre) + " " + (para ? para : "") + (/b/.test(modo) ? ", en modo binario" : "") + ". Devuelve la dirección de un " + cod("FILE") + ", la ficha con la que el programa usa el archivo."
            : cod("fopen") + " no puede abrir " + cod(e.nombre) + (e.error ? ": " + esc(e.error) : "") + ". Devuelve " + cod("NULL") + ".");
        }
        if (e.tipo === "fclose") {
          let pendiente = null;
          a.pila.forEach(m => m.variables.forEach(v => { if (v.clase === "puntero" && v.valor === e.dir && v.archivo && !v.archivo.cerrado && v.archivo.escribir) pendiente = v.archivo.escribir; }));
          partes.push(cod("fclose") + " cierra " + cod(e.nombre || "el archivo") + (pendiente ? ": antes escribe en el disco lo que quedaba en su búfer, y después" : " y") + " libera su " + cod("FILE") + ".");
        }
        if (e.tipo === "free") {
          const quien = [];
          p.pila.forEach(m => m.variables.forEach(v => { if (v.clase === "puntero" && v.valor === e.dir) quien.push(cod(v.nombre)); }));
          partes.push(cod("free") + " devuelve el bloque de " + cod(hex(e.dir)) + " al montón." + libreDentro(p, e.dir, a) +
            (quien.length ? " " + lista(quien) + (quien.length === 1 ? " sigue" : " siguen") + " guardando esa dirección, pero lo que " + (quien.length === 1 ? "señala" : "señalan") + " ya no es del programa." : ""));
        }
      }
      if (leeEn[i]) partes.push("La línea " + a.linea + " lee de la entrada lo que escribe el usuario: " + cod(leeEn[i].replace(/\n$/, "↵")) + ".");
      // lo que cambia, agrupado por la línea que lo ha hecho
      // la línea que se ha ejecutado en este paso: la de arriba de la pila, o, si una función acaba de
      // volver, la de quien la llamó, que termina lo que estaba haciendo
      const quien = p.vuelve ? (a.pila.find(f => f.marco === p.pila[0].marco && f.funcion === p.pila[0].funcion) || a.pila[0]).linea : a.linea;
      // si la línea cambia una variable con *puntero = …, a través de qué puntero
      const atraves = v => {
        const fuente = lineas[quien - 1] || "";
        for (const m of p.pila) for (const w of m.variables)
          if (w.clase === "puntero" && w.valor === v.dir && new RegExp("\\*\\s*" + w.nombre + "\\b").test(fuente)) return " (a través de " + cod("*" + w.nombre) + ")";
        for (const m of p.pila) for (const w of m.variables)
          if (w.clase === "puntero" && new RegExp("\\*\\*\\s*" + w.nombre + "\\b").test(fuente))
            for (const m2 of p.pila) for (const u of m2.variables)
              if (u.clase === "puntero" && u.dir === w.valor && u.valor === v.dir) return " (a través de " + cod("**" + w.nombre) + ")";
        return "";
      };
      const porLinea = new Map();
      const anota = (linea, txt) => { if (!porLinea.has(linea)) porLinea.set(linea, []); porLinea.get(linea).push(txt); };
      const dice = v => {
        if (v.sinDireccion) return "la dirección de la función " + cod(v.funcion);
        if (v.clase === "puntero" && v.valor) {
          const d = destino(v.valor, sitios, v.tam_destino);
          if ((!d || d.fuera) && v.funcion !== undefined) return cod(hex(v.valor)) + ", la dirección de la función " + cod(v.funcion) + (v.seccion ? ", en " + cod(v.seccion) : "");
          if ((!d || d.fuera) && v.archivo) return cod(hex(v.valor)) + ", la dirección del " + cod("FILE") + " con el que el programa usa " + cod(v.archivo.nombre);
          if (!d || d.fuera) return cod(hex(v.valor)) + (v.cadena !== undefined ? ", la dirección del texto " + cod('"' + v.cadena + '"') + (v.zona ? ", en una zona de la memoria de solo lectura" + (v.seccion ? " (" + cod(v.seccion) + ")" : "") : "") : "");
          const inicio = d.monton && /^bloque \d+(\[0\])?$/.test(d.nombre);
          return cod(hex(v.valor)) + (inicio ? ", la dirección del " + cod(d.nombre.replace(/\[0\]$/, "")) : ", la dirección de " + cod(d.nombre));
        }
        let t = cod(conTexto(v));
        const ex = exacto(v);
        if (ex) t += " (en realidad, " + cod(ex) + ")";
        if (C.bits && ["entero", "char"].includes(v.clase) && v.bytes && v.tam <= 8) t += " (en binario, " + cod(bitsCortos(v)) + ")";
        if (["entero", "char", "real", "bool"].includes(v.clase) && v.bytes && v.tam <= 8)
          t += (v.tam === 1 ? ": su byte es " : ": sus " + v.tam + " bytes son ") + cod((v.bytes.match(/../g) || []).join(" "));
        return t;
      };
      // los campos de un struct que cambian, uno a uno, y por qué puntero (p->nota); en una union,
      // el campo que se escribe y los demás, que cambian con él porque comparten los bytes
      const valorDe = c => { const ex = exacto(c); return cod(texto(c)) + (ex ? " (en realidad, " + cod(ex) + ")" : ""); };
      const cambiosCampos = (v, w) => {
        const fuente = lineas[quien - 1] || "";
        const porFlecha = c => {
          for (const m of p.pila) for (const u of m.variables)
            if (u.clase === "puntero" && u.valor === v.dir && new RegExp("\\b" + u.nombre + "\\s*->\\s*" + c.nombre + "\\b").test(fuente))
              return " (a través de " + cod(u.nombre + "->" + c.nombre) + ")";
          return atraves(c);
        };
        const cambian = v.campos.filter((c, j) => w.campos[j].bytes !== c.bytes);
        if (!cambian.length) return "cambian bytes del relleno de " + cod(v.nombre) + ", que no son de ningún campo";
        if (v.clase === "struct") return lista(cambian.flatMap(c => {
          // un array dentro del struct: casilla a casilla, como los arrays sueltos
          const ca = w.campos[v.campos.indexOf(c)];
          if (elementos(c) && c.texto === undefined && ca.elementos && ca.elementos.length === c.elementos.length)
            return c.elementos.map((e, j) => ca.elementos[j].bytes !== e.bytes ? cod(v.nombre + "." + c.nombre + "[" + j + "]") + porFlecha(c) + " pasa a valer " + dice(e) : null).filter(Boolean);
          return [cod(v.nombre + "." + c.nombre) + porFlecha(c) + " pasa a valer " + dice(c)];
        }));
        const escrito = fuente.match(new RegExp("\\b" + v.nombre + "\\s*(?:\\.|->)\\s*(\\w+)\\s*=(?!=)"));
        const prim = cambian.find(c => escrito && c.nombre === escrito[1]) || cambian[0], otros = cambian.filter(c => c !== prim);
        let t = cod(v.nombre + "." + prim.nombre) + porFlecha(prim) + " pasa a valer " + valorDe(prim);
        if (otros.length) t += ". Los campos de una unión comparten los mismos " + v.tam + " bytes, ahora " + cod((v.bytes.match(/../g) || []).join(" ")) +
          ", así que " + lista(otros.map(c => cod(v.nombre + "." + c.nombre))) + (otros.length === 1 ? " también cambia: vale " : " también cambian: valen ") + lista(otros.map(valorDe));
        return t;
      };
      let aparecen = [], van = [];
      p.pila.forEach((m, n) => {
        if (n < nuevos) return;
        const ma = a.pila.find(f => f.marco === m.marco && f.funcion === m.funcion);
        if (!ma) return;
        const viejas = Object.fromEntries(ma.variables.map(v => [v.nombre, v]));
        const nuevas = Object.fromEntries(m.variables.map(v => [v.nombre, v]));
        m.variables.forEach(v => {
          const w = viejas[v.nombre];
          if (!w) { if (m === p.pila[0]) aparecen.push(cod(v.nombre)); return; }
          const antes = sinDeclarar(i - 1, ma, w), ahora = sinDeclarar(i, m, v);
          if (antes && !ahora) anota(quien, cod(v.nombre) + atraves(v) + " recibe su primer valor, " + dice(v));
          else if (!ahora && w.bytes !== v.bytes) {
            if (elementos(v) && w.elementos && w.elementos.length === v.elementos.length && v.texto === undefined)
              v.elementos.forEach((e, j) => { if (w.elementos[j].bytes !== e.bytes) anota(quien, cod(v.nombre + "[" + j + "]") + atraves(e) + " pasa a valer " + dice(e)); });
            else if (campos(v) && w.campos && w.campos.length === v.campos.length) anota(quien, cambiosCampos(v, w));
            else anota(quien, cod(v.nombre) + atraves(v) + " pasa a valer " + dice(v));
          }
        });
        if (m === p.pila[0]) van = ma.variables.filter(v => !nuevas[v.nombre]).map(v => cod(v.nombre));
      });
      // las globales y las static que cambian
      const glAntes = {};
      (a.globales || []).forEach(v => { glAntes[(v.funcion || "") + "/" + v.nombre] = v; });
      (p.globales || []).forEach(v => {
        const w = glAntes[(v.funcion || "") + "/" + v.nombre];
        if (!w || w.bytes === v.bytes) return;
        const nombre = v.funcion ? cod(v.nombre) + " (la " + cod("static") + " de " + cod(v.funcion) + ")" : cod(v.nombre);
        if (elementos(v) && w.elementos && w.elementos.length === v.elementos.length && v.texto === undefined)
          v.elementos.forEach((e, j) => { if (w.elementos[j].bytes !== e.bytes) anota(quien, cod(v.nombre + "[" + j + "]") + atraves(e) + " pasa a valer " + dice(e)); });
        else if (campos(v) && w.campos && w.campos.length === v.campos.length) anota(quien, cambiosCampos(v, w));
        else anota(quien, nombre + atraves(v) + " pasa a valer " + dice(v));
      });
      // el montón: los elementos que cambian, con el nombre del puntero que los señala
      (p.monton || []).forEach((b, n) => {
        const ba = (a.monton || []).find(x => x.dir === b.dir);
        if (!ba || !b.vivo || !ba.vivo) return;
        // el nombre del bloque: el puntero que lo señala, mejor si es el que sale en la línea
        const fuente = lineas[quien - 1] || "", senalan = [];
        p.pila.forEach(m => m.variables.forEach(v => { if (v.clase === "puntero" && v.valor === b.dir) senalan.push(v.nombre); }));
        const base = senalan.find(x => new RegExp("\\b" + x + "\\b").test(fuente)) || senalan[0] || "bloque " + (n + 1);
        const conPuntero = senalan.length > 0;
        if (b.elementos && ba.elementos && b.elementos.length && b.elementos[0].clase === "char") {
          if (b.bytes !== ba.bytes) anota(quien, "el bloque " + (conPuntero ? "que señala " + cod(base) : cod(base)) + " guarda ahora el texto " + cod('"' + textoBloque(b) + '"'));
        }
        else if (b.elementos && ba.elementos && b.elementos.length === 1 && campos(b.elementos[0]) && ba.elementos[0] && ba.elementos[0].campos) {
          const e = b.elementos[0], ea = ba.elementos[0];
          e.campos.forEach((c, j) => {
            if (!ea.campos[j] || ea.campos[j].bytes === c.bytes) return;
            anota(quien, (conPuntero ? cod(base + "->" + c.nombre) : "el campo " + cod(c.nombre) + " del " + cod(base)) + " pasa a valer " + dice(c));
          });
        }
        else if (b.elementos && ba.elementos) b.elementos.forEach((e, j) => {
          const nombre = !conPuntero ? base + "[" + j + "]" : b.elementos.length === 1 ? "*" + base : base + "[" + j + "]";
          if (ba.elementos[j] && ba.elementos[j].bytes !== e.bytes) anota(quien, cod(nombre) + " pasa a valer " + dice(e));
        });
        else if (b.bytes !== ba.bytes) anota(quien, "cambian bytes del " + cod("bloque " + (n + 1)));
      });
      const perdidos = [];
      (p.monton || []).forEach((b, n) => { if (b.vivo && perdidoEn(i, b.dir) && !perdidoEn(i - 1, b.dir)) perdidos.push(n + 1); });
      const ctl = control(a.linea, p.linea, nuevos > 0 || !!p.vuelve);
      if (ctl) anota(a.linea, ctl);
      // si la función que acaba de volver la había llamado la biblioteca (qsort…), lo que cambia en este
      // paso lo ha hecho la biblioteca mientras tanto, no la llave final de esa función
      const marcoQueVuelve = p.vuelve && a.pila[0].funcion === p.vuelve.funcion ? a.pila[0] : null;
      const libDe = m => {
        const debajo = a.pila[a.pila.indexOf(m) + 1];
        const usadas = debajo ? (lineas[debajo.linea - 1] || "").match(/\b\w+(?=\s*\()/g) || [] : [];
        return usadas.find(u => m.desde === u || m.desde.startsWith(u + "_") || m.desde.endsWith("_" + u)) || m.desde;
      };
      // los archivos: lo que cambia en el búfer de cada FILE * y lo que cambia en el disco
      const fichas = paso => {
        const m = new Map();
        paso.pila.forEach(fr => fr.variables.forEach(v => {
          if (v.clase === "puntero" && v.archivo && !v.archivo.cerrado && !sinDeclarar(pasos.indexOf(paso), fr, v)) {
            if (!m.has(v.valor)) m.set(v.valor, { f: v.archivo, nombres: [] });
            if (!m.get(v.valor).nombres.includes(v.nombre)) m.get(v.valor).nombres.push(v.nombre);
          }
        }));
        return m;
      };
      const corta = t => { const x = t.length > 60 ? t.slice(0, 60) + "…" : t; return cod('"' + x.replace(/\n/g, "↵") + '"'); };
      const archivoAntes = fichas(a), archivoAhora = fichas(p);
      const notasBufer = [];
      const anotaBufer = txt => notasBufer.push(txt);
      const notasArchivo = [];
      for (const [dir, { f, nombres }] of archivoAhora) {
        const ant = archivoAntes.get(dir);
        if (!ant || ant.f.nombre !== f.nombre) continue;
        const fa = ant.f, quien_ = lista(nombres.map(cod));
        const mismo = (x, y) => JSON.stringify(x) === JSON.stringify(y);
        const fuenteLinea = lineas[quien - 1] || "";
        const avanza = (f.posicion || 0) - (fa.posicion || 0);
        if (!mismo(fa.escribir, f.escribir)) {
          if (typeof f.escribir === "object") anotaBufer("el búfer de " + quien_ + " pasa a guardar " + largo(f.escribir) + " bytes que no son texto: todavía no están en el disco");
          else if (f.escribir && typeof fa.escribir === "string" && f.escribir.startsWith(fa.escribir))
            anotaBufer("el búfer de " + quien_ + " guarda " + corta(f.escribir.slice(fa.escribir.length)) + (fa.escribir ? ", detrás de lo que ya tenía" : "") + ": todavía no está en el disco");
          else if (!f.escribir) anotaBufer("el búfer de " + quien_ + " se vacía: sus " + largo(fa.escribir) + " bytes pasan al disco");
          else anotaBufer("el búfer de " + quien_ + " pasa a tener " + corta(f.escribir));
        } else if (avanza && /\b(fseek|rewind|fsetpos)\s*\(/.test(fuenteLinea)) {
          anotaBufer("la posición de " + quien_ + " salta al byte " + f.posicion + ", sin leer nada de lo que hay antes");
        } else if (avanza > 0) {
          anotaBufer(quien_ + " lee del disco " + avanza + (avanza === 1 ? " byte" : " bytes") + " de una vez y los guarda en su búfer" +
            (f.leer ? ": quedan por entregar " + (typeof f.leer === "object" ? largo(f.leer) + " bytes" : corta(f.leer)) : ", que lo entrega todo enseguida"));
        } else if (!mismo(fa.leer, f.leer)) {
          if (f.leer) anotaBufer("en el búfer de " + quien_ + " quedan por entregar " + (typeof f.leer === "object" ? largo(f.leer) + " bytes" : corta(f.leer)));
          else anotaBufer("el búfer de " + quien_ + " ya lo ha entregado todo");
        }
        if (f.fin && !fa.fin) anotaBufer(quien_ + " ha llegado al final del archivo: ya no queda nada que leer");
      }
      const enDisco = {};
      (a.archivos || []).forEach(x => { enDisco[x.nombre] = x; });
      for (const x of p.archivos || []) {
        const ant = enDisco[x.nombre];
        delete enDisco[x.nombre];
        const contenido = x.texto !== undefined ? (x.tam ? ": " + corta(x.texto) : "") : ", que no son texto";
        if (!ant) notasArchivo.push("Aparece en el disco el archivo " + cod(x.nombre) + (x.tam ? ", con " + x.tam + (x.tam === 1 ? " byte" : " bytes") : ", vacío") + ".");
        else if (ant.tam !== x.tam || ant.texto !== x.texto || ant.bytes !== x.bytes)
          notasArchivo.push("En el disco, " + cod(x.nombre) + " pasa a tener " + x.tam + (x.tam === 1 ? " byte" : " bytes") + contenido + ".");
      }
      for (const nombre in enDisco) notasArchivo.push(cod(nombre) + " desaparece del disco.");
      for (const [linea, xs] of porLinea) {
        if (marcoQueVuelve && marcoQueVuelve.desde && linea === marcoQueVuelve.linea)
          partes.push("Mientras tanto, " + cod(libDe(marcoQueVuelve)) + " cambia cosas de sitio: " + lista(xs).replace(/\.$/, "") + ".");
        else partes.push("Línea " + linea + ": " + lista(xs).replace(/\.$/, "") + ".");
      }
      // lo del búfer: con la línea que lo hace; si esa línea ya ha dicho algo, en frases aparte
      if (notasBufer.length) {
        if (porLinea.has(quien)) notasBufer.forEach(t => partes.push(t.charAt(0).toUpperCase() + t.slice(1) + "."));
        else partes.push("Línea " + quien + ": " + lista(notasBufer) + ".");
      }
      partes.push(...notasArchivo);
      if (aparecen.length) partes.push("Empieza el bloque de la línea " + p.linea + ": " + (aparecen.length === 1 ? "aparece " + lista(aparecen) + ", que solo existe dentro de él. Aún no tiene valor; se lo dará esa línea."
        : "aparecen " + lista(aparecen) + ", que solo existen dentro de él. Aún no tienen valor; se lo darán sus líneas."));
      if (van.length) partes.push(lista(van) + (van.length === 1 ? " desaparece" : " desaparecen") + ": su bloque ha terminado.");
      if (perdidos.length) partes.push((perdidos.length === 1 ? "El " + cod("bloque " + perdidos[0]) + " ya no lo señala ningún puntero: queda <b>perdido</b>. Sigue reservado, y nadie podrá liberarlo"
        : "Los bloques " + lista(perdidos.map(x => cod("bloque " + x))) + " ya no los señala ningún puntero: quedan <b>perdidos</b>. Siguen reservados, y nadie podrá liberarlos") + ": es una <b>fuga de memoria</b>.");
      if (p.escribe) partes.push("La línea " + quien + " escribe " + cod(p.escribe.replace(/\n/g, "↵")) + " en la terminal.");
      const cierra = (lineas[p.linea - 1] || "").trim() === "}";
      if (cierra && /\breturn\b/.test(lineas[a.linea - 1] || "")) {
        const fn = p.pila[0].funcion;
        partes.push(/\breturn\s*;/.test(lineas[a.linea - 1] || "")
          ? "Línea " + a.linea + ": " + cod("return;") + ", sin valor, termina " + cod(fn) + " ahí mismo. Queda la llave que cierra la función: con ella se sale de " + cod(fn) + "."
          : "Línea " + a.linea + ": " + cod("return") + " deja preparado el valor que devuelve " + cod(fn) + ". Queda la llave que cierra la función: con ella se sale de " + cod(fn) + ".");
      } else if (cierra && !partes.length) partes.push("Línea " + a.linea + " hecha. Queda la llave que cierra la función: con ella se sale de " + cod(p.pila[0].funcion) + ".");
      if (!partes.length) {
        // un índice escrito a mano que se sale del array: lo que se pisa no se ve en la memoria
        const fuera = [];
        for (const m of a.pila) for (const v of m.variables) if (v.clase === "array" && v.elementos) {
          const re = new RegExp("\\b" + v.nombre + "\\s*\\[\\s*(\\d+)\\s*\\]", "g");
          let r;
          while ((r = re.exec(lineas[a.linea - 1] || ""))) if (+r[1] >= v.elementos.length) fuera.push([v, +r[1]]);
        }
        if (fuera.length) {
          const [v, ix] = fuera[0], n = v.elementos.length;
          partes.push("Línea " + a.linea + ": " + cod(v.nombre + "[" + ix + "]") + " no existe: " + cod(v.nombre) + " tiene " + n + " elementos, del " + cod(v.nombre + "[0]") + " al " + cod(v.nombre + "[" + (n - 1) + "]") +
            ". La línea escribe igualmente en la dirección donde estaría, " + cod(hex(v.dir + ix * v.elementos[0].tam)) + ", que no es de ninguna variable de las que se ven aquí. C no comprueba nada.");
        }
      }
      if (!partes.length) partes.push("Línea " + a.linea + ": no cambia ningún byte de la memoria. Si escribe algo, es lo mismo que ya había.");
    }
    return partes.join(" ");
  }

  function pinta() {
    const fin = compila && k === pasos.length;
    const paso = compila ? pasos[Math.min(k, pasos.length - 1)] : null;
    // en el laboratorio, si el intérprete llega a algo que no sabe hacer, o al máximo de pasos: se queda ahí, con la memoria de entonces
    const corta = fin && (D.noSoportado || D.cortado);
    pintaCodigo(!compila ? null : corta ? (D.noSoportado || paso).linea : fin ? (D.senal ? lineaSenal() : null) : paso.linea, fin && (D.senal || D.noSoportado) ? "error" : null);
    q(".tc-donde").textContent = !compila ? "no compila" : corta ? "el laboratorio se para" : fin ? (D.senal ? "se para" : "ha terminado") : "va a ejecutar la línea " + paso.linea;
    pintaTerminal(compila ? (fin ? pasos.length : k + 1) : 0, fin);
    if (fin && !D.senal && !corta) { q(".tc-mem").innerHTML = '<p class="tc-vacio">La pila está vacía: el programa ha terminado.</p>'; q(".tc-mem-tam").textContent = ""; }
    else pintaMemoria(paso, compila && k > 0 && !fin ? pasos[k - 1] : null, fin ? pasos.length - 1 : k);
    if (compila) pintaDisco(paso, k > 0 && !fin ? pasos[k - 1] : null, fin);
    const n = q(".tc-narr");
    n.innerHTML = narra(k) + (notas[k + 1] ? " " + notas[k + 1] : "");
    n.classList.toggle("error", !compila || (fin && !!D.senal));
    q(".tc-cuenta").textContent = "paso " + (k + 1) + " de " + total;
    q(".atras").disabled = k === 0;
    q(".paso").disabled = k === total - 1;
  }
  const para = () => { clearInterval(timer); timer = null; q(".repro").textContent = "Reproducir"; };
  q(".paso").onclick = () => { para(); if (k < total - 1) { k++; pinta(); } };
  q(".atras").onclick = () => { para(); if (k > 0) { k--; pinta(); } };
  q(".reini").onclick = () => { para(); k = 0; pinta(); };
  q(".repro").onclick = () => {
    if (timer) return para();
    if (k === total - 1) k = 0;
    q(".repro").textContent = "Pausa";
    timer = setInterval(() => { if (k >= total - 1) return para(); k++; pinta(); }, 1400);
  };
  pinta();
}

export { dibuja };
export default { render };
