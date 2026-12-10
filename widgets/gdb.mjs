// gdb.mjs · una sesión de gdb, orden a orden (AC Institut · anywidget)
// Enseña el programa, con la línea donde está parado y las paradas que hay, y la terminal con las
// órdenes de gdb y lo que contesta. Se avanza orden a orden con los botones.
// Todo sale de datos/gdb/NOMBRE.json, que graba herramientas/depurar.py con GCC y gdb de verdad:
// el visualizador no calcula nada, solo lo cuenta.
const ESTILOS = `
.gd{ --acento:#7A1F36; --suave:#F6F0EE; --oscuro:#5A1628; --banda:#6B6B6B; --filete:#9A9A9A; --fila:#D4D4D4;
  --fondo:#F4F4F4; --sub:#333; --tinta:#111; --vigila:#1E4A6B;
  --titulo:"Montserrat","Helvetica Neue",Arial,sans-serif; --texto:"Arimo","Liberation Sans",Arial,sans-serif;
  --mono:"IBM Plex Mono",ui-monospace,Menlo,monospace;
  font:400 15px/1.55 var(--texto); color:var(--tinta); background:#fff; display:flex; flex-direction:column; gap:16px;
  padding:16px; border:1px solid var(--fila); border-radius:10px; margin:1.25rem 0; }
.gd *{ box-sizing:border-box; min-width:0; }
.gd p{ margin:0; }
.gd-cab{ display:flex; justify-content:space-between; align-items:baseline; gap:10px; flex-wrap:wrap; }
.gd-tit{ font:700 18px/1.2 var(--titulo); }
.gd-etq{ font:600 10.5px/1 var(--titulo); letter-spacing:.1em; text-transform:uppercase; color:var(--acento);
  border:1.5px solid var(--acento); border-radius:6px; padding:5px 8px; }
.gd-idea{ border-left:4px solid var(--acento); padding:2px 0 2px 12px; color:var(--sub); }
.gd-caja{ border:2px solid var(--tinta); background:#fff; }
.gd-barra{ background:var(--acento); color:#fff; padding:6px 12px; font:600 10.5px/1.2 var(--titulo); letter-spacing:.12em;
  text-transform:uppercase; display:flex; justify-content:space-between; gap:2px 8px; flex-wrap:wrap; }
.gd-barra.negro{ background:var(--tinta); }
pre.gd-codigo{ margin:0; font:400 14px/1.85 var(--mono); overflow-x:auto; background:var(--fondo); padding:6px 0; border:0; }
.gd .ln{ display:flex; align-items:center; white-space:pre; padding-right:12px; border-left:4px solid transparent; min-width:max-content; }
.gd .ln .pa{ width:20px; flex:none; text-align:center; font-size:11px; color:var(--acento); }
.gd .ln .pa.off{ color:var(--filete); }
.gd .ln .fl{ width:16px; flex:none; text-align:center; font-size:11px; color:transparent; }
.gd .ln .no{ width:2.4ch; flex:none; text-align:right; color:var(--filete); margin-right:12px; }
.gd .ln.activa{ border-left-color:var(--acento); background:#F2DDE2; }
.gd .ln.activa .fl{ color:var(--acento); }
.gd .ln.activa.error{ background:#F7CED6; border-left-color:var(--oscuro); }
.gd .kw{ color:var(--acento); font-weight:600; } .gd .ty{ color:var(--oscuro); } .gd .str{ color:#4A5A2A; }
.gd .num{ color:#1E4A6B; } .gd .com{ color:var(--filete); font-style:italic; } .gd .pp{ color:#7A5A1F; }
.gd-pie{ padding:6px 12px; font:400 13px/1.5 var(--texto); color:var(--sub); border-top:1px solid var(--fila); }
.gd-pie code{ font:400 12.5px/1.4 var(--mono); }
.gd-pie .vig{ color:var(--vigila); font-weight:600; }
.gd-narr{ background:var(--suave); border-left:4px solid var(--acento); padding:10px 14px; min-height:3.2em; }
.gd-narr code, .gd code{ font:400 13px/1.4 var(--mono); background:#fff; padding:1px 4px; border-radius:3px; }
pre.gd-term{ margin:0; padding:10px 12px; font:400 13px/1.45 var(--mono); background:#1B1B1B; color:#EDEDED; overflow:auto;
  max-height:26em; white-space:pre; }
pre.gd-term .prompt{ color:#9A9A9A; } pre.gd-term .orden{ color:#fff; font-weight:600; }
pre.gd-term .prog{ color:#A8D5A2; } pre.gd-term .avi{ color:#F2D38A; } pre.gd-term .viejo{ opacity:.55; }
pre.gd-term .actual{ background:#2E2A2B; display:block; min-width:max-content; }
.gd-leyenda{ font:400 12.5px/1.4 var(--texto); color:var(--banda); padding:6px 12px; border-top:1px solid var(--fila); }
.gd-leyenda .prog{ color:#3E7A36; font-weight:600; }
.gd-mandos{ display:flex; gap:8px; flex-wrap:wrap; align-items:center; }
.gd-mandos button{ font:600 14px/1 var(--titulo); min-height:40px; padding:0 14px; border:2px solid var(--tinta); background:#fff; color:var(--tinta); border-radius:6px; cursor:pointer; }
.gd-mandos button.pri{ background:var(--acento); border-color:var(--acento); color:#fff; }
.gd-mandos button:disabled{ opacity:.4; cursor:default; }
.gd-mandos button:focus-visible{ outline:3px solid var(--acento); outline-offset:2px; }
.gd-cuenta{ margin-left:auto; font:500 13px/1 var(--mono); color:var(--banda); }
`;

const PLANTILLA = `
<div class="gd-cab"><p class="gd-tit"></p><span class="gd-etq"></span></div>
<p class="gd-idea"></p>
<div class="gd-caja"><div class="gd-barra"><span>Programa</span><span class="estado"></span></div><pre class="gd-codigo"></pre><p class="gd-pie"></p></div>
<p class="gd-narr" aria-live="polite"></p>
<div class="gd-mandos"><button class="inicio" aria-label="Al principio">⏮</button><button class="atras" aria-label="Orden anterior">◀</button>
  <button class="pri sig">Orden ▶</button><button class="todo">Todo</button><span class="gd-cuenta"></span></div>
<div class="gd-caja"><div class="gd-barra negro"><span>Terminal</span><span>gdb y el programa</span></div><pre class="gd-term"></pre>
  <p class="gd-leyenda">En blanco, las órdenes y lo que contesta gdb; en <span class="prog">verde</span>, lo que escribe el programa.</p></div>
`;

const PALABRAS = new Set(("auto break case const constexpr continue default do else enum extern for goto if inline register restrict " +
  "return sizeof static static_assert struct switch typedef typeof union volatile while alignas alignof nullptr true false").split(" "));
const TIPOS = new Set("int char short long float double void bool signed unsigned size_t FILE".split(" "));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const cod = s => "<code>" + esc(s) + "</code>";
const lista = xs => xs.length <= 1 ? xs.join("") : xs.slice(0, -1).join(", ") + " y " + xs[xs.length - 1];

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

// la orden de gdb, sin abreviaturas: «b 12» es break, «n» es next…
const ABREV = { b: "break", br: "break", r: "run", n: "next", s: "step", c: "continue", cont: "continue", p: "print", bt: "backtrace",
  where: "backtrace", f: "frame", d: "delete", fin: "finish", i: "info", l: "list", u: "until", disp: "display" };
function verbo(orden) {
  const m = orden.trim().match(/^([A-Za-z-]+)(.*)$/) || ["", orden, ""];
  return { v: ABREV[m[1]] || m[1], arg: m[2].trim() };
}
// ¿llama la línea a alguna función? (un nombre seguido de «(» que no sea if, for, while, sizeof…)
const LLAMA = /\b(?!(?:if|for|while|switch|return|sizeof)\b)[A-Za-z_]\w*\s*\(/;

function render({ model, el }) {
  const C = model.get("config") || {};
  const archivo = model.get("archivo");
  if (!archivo) { el.textContent = "Falta la sesión de gdb: ejecuta herramientas/depurar.py sobre este programa."; return; }
  el.innerHTML = '<p style="font:500 13px/1.4 sans-serif;color:#6B6B6B;margin:0;padding:12px 0">Cargando el visualizador…</p>';
  return fetch(new URL("../" + archivo, import.meta.url))
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(t => { el.innerHTML = ""; dibuja(el, C, t); })
    .catch(() => { el.textContent = "No se ha podido cargar el visualizador (" + archivo + ")."; });
}

function dibuja(el, C, D) {
  el.innerHTML = "<style>" + ESTILOS + '</style><div class="gd">' + PLANTILLA + "</div>";
  const q = s => el.querySelector(s);
  const lineas = D.codigo.replace(/\n$/, "").split("\n");
  const P = D.pasos;
  q(".gd-tit").textContent = C.titulo || "";
  q(".gd-etq").textContent = C.etiqueta || "";
  q(".gd-idea").textContent = C.idea || "";
  if (!C.idea) q(".gd-idea").style.display = "none";
  const notas = C.notas || {};
  let k = -1;   // la última orden dada (-1: ninguna todavía)

  const enLinea = d => d && d.linea ? "la línea " + d.linea + (d.funcion ? " de " + cod(d.funcion) : "") : d && d.funcion ? cod(d.funcion) + ", fuera del programa" : "";
  const textoLinea = L => cod((lineas[L - 1] || "").trim());

  // lo que escribe gdb y lo que escribe el programa, en el orden en que salen en la terminal
  function bloque(p) {
    const g = p.gdb ? p.gdb.split("\n") : [];
    const prog = p.programa ? '<span class="prog">' + esc(p.programa.replace(/\n$/, "")) + "</span>\n" : "";
    let primero = "";
    if (g.length && /^(Starting program:|Continuing\.|Run till exit)/.test(g[0])) primero = esc(g.shift()) + "\n";
    const resto = g.length ? esc(g.join("\n")) + "\n" : "";
    return primero + prog + resto;
  }

  function pintaTerm() {
    const ini = '<span class="prompt">$ </span>' + esc(D.compilacion.orden) + "\n" +
      (D.compilacion.mensajes ? '<span class="avi">' + esc(D.compilacion.mensajes.replace(/\n$/, "")) + "</span>\n" : "") +
      '<span class="prompt">$ </span>gdb -q ./programa\n' + (D.inicio ? esc(D.inicio) + "\n" : "");
    const partes = [ini];
    for (let j = 0; j <= k; j++) {
      const txt = '<span class="prompt">(gdb) </span><span class="orden">' + esc(P[j].orden) + "</span>\n" + bloque(P[j]);
      partes.push('<span class="' + (j === k ? "actual" : "viejo") + '">' + txt + "</span>");
    }
    if (k < P.length - 1) partes.push('<span class="prompt">(gdb) </span>');
    const t = q(".gd-term");
    t.innerHTML = partes.join("");
    t.scrollTop = t.scrollHeight;
  }

  function pintaCodigo() {
    const p = k >= 0 ? P[k] : null;
    const L = p && p.donde ? p.donde.linea : 0;
    const paradas = p ? p.paradas : [];
    const senal = p && /Program (received|terminated with) signal/.test(p.gdb);
    q(".gd-codigo").innerHTML = lineas.map((l, j) => {
      const n = j + 1, br = paradas.filter(b => b.tipo === "break" && b.linea === n);
      const marca = br.length ? '<span class="pa' + (br.some(b => b.activa) ? "" : " off") + '" title="parada ' + br.map(b => b.numero).join(", ") + '">●</span>' : '<span class="pa"></span>';
      return '<span class="ln' + (n === L ? " activa" + (senal ? " error" : "") : "") + '">' + marca + '<span class="fl">▶</span><span class="no">' + n + "</span><span>" + (colorea(l) || " ") + "</span></span>";
    }).join("");
    const vig = paradas.filter(b => b.tipo === "watch");
    const brs = paradas.filter(b => b.tipo === "break");
    const pie = [];
    pie.push(brs.length ? "Paradas: " + lista(brs.map(b => b.numero + " en la línea " + (b.linea || "?") + (b.condicion ? " si " + cod(b.condicion) : "") + (b.activa ? "" : " (desactivada)"))) + "." : "Sin paradas.");
    if (vig.length) pie.push('Vigila: <span class="vig">' + lista(vig.map(b => cod(b.expresion))) + "</span>.");
    q(".gd-pie").innerHTML = pie.join(" ");
    q(".estado").textContent = !p ? "sin arrancar" : p.donde ? "parado en " + (p.donde.linea ? "la línea " + p.donde.linea : p.donde.funcion) : "sin ejecutar";
  }

  function narra() {
    if (k < 0) return "El programa está compilado con " + cod("-g") + ", que guarda en el ejecutable de qué línea sale cada instrucción y dónde está cada variable, y con " +
      cod("-O0") + ", que no cambia nada de sitio. Con " + cod("gdb -q ./programa") + ", gdb lo abre, pero todavía no lo ejecuta: espera órdenes. Pulsa «Orden ▶».";
    const p = P[k], ant = k > 0 ? P[k - 1].donde : null, d = p.donde, { v, arg } = verbo(p.orden), g = p.gdb || "";
    const partes = [];
    const fin = g.match(/\[Inferior 1 \(process \d+\) exited (normally|with code (\d+))\]/);
    const senal = g.match(/Program received signal (\w+), ([^\n]+)/);
    const vigila = g.match(/(?:Hardware )?[Ww]atchpoint (\d+): ([^\n]+)\n\nOld value = ([^\n]+)\nNew value = ([^\n]+)/);
    const parada = g.match(/Breakpoint (\d+), /);
    const valor = g.match(/^\$(\d+) = ([\s\S]+)$/m);
    const llega = () => {
      if (fin) return "El programa termina" + (fin[2] ? " con el código " + fin[2] : " normalmente") + ": gdb ya no tiene nada que enseñar.";
      if (senal) return "El programa recibe " + cod(senal[1]) + " (" + esc(senal[2].replace(/\.$/, "")) + ") en " + enLinea(d) + ". Sin gdb, el sistema lo mataría ahí; con gdb, se queda parado en la línea que falla, vivo, y se le pueden hacer preguntas.";
      if (vigila) return "Se para porque " + cod(vigila[2]) + " ha cambiado: valía " + cod(vigila[3]) + " y ahora vale " + cod(vigila[4]) + ". gdb se para justo después de la instrucción que lo ha cambiado: lo que marca, " + enLinea(d) + ", es lo siguiente que se va a ejecutar.";
      if (parada) return "Se para en la parada " + parada[1] + ", en " + enLinea(d) + " (" + textoLinea(d.linea) + "), que todavía no se ha ejecutado.";
      return d ? "Se para en " + enLinea(d) + "." : "";
    };
    if (p.error) partes.push("gdb no puede, y lo dice: " + cod(g.split("\n").pop()) + ".");
    else if (v === "break" || v === "tbreak") {
      const b = p.paradas[p.paradas.length - 1];
      const sitio = arg.split(/\s+/)[0];
      partes.push("Pone la parada " + b.numero + " en la línea " + b.linea + (/^\d+$/.test(sitio) ? "" : ", la primera de " + cod(sitio)) + (b.condicion ? ", pero solo si " + cod(b.condicion) + " es verdad cuando llegue" : "") +
        ": cuando el programa vaya a ejecutarla, gdb lo parará antes." + (k === 0 || !P[k - 1].donde ? " El programa no está en marcha: de momento, solo se apunta dónde parar." : ""));
    } else if (v === "watch") partes.push("Pone un punto de vigilancia en " + cod(arg) + ": gdb parará el programa en cuanto cambie su valor, lo cambie quien lo cambie." +
      (/Hardware watchpoint/.test(g) ? " Lo vigila el propio procesador (" + cod("Hardware watchpoint") + "), así que el programa no va más lento." : ""));
    else if (v === "run") partes.push("Arranca el programa dentro de gdb. " + llega());
    else if (v === "continue") partes.push("Deja seguir al programa. " + llega());
    else if (v === "next") partes.push(fin || senal || vigila || parada ? "Ejecuta " + enLinea(ant) + ". " + llega()
      : "Ejecuta " + enLinea(ant) + " entera" + (ant && LLAMA.test(lineas[ant.linea - 1] || "") ? ", con las funciones a las que llame," : "") + " y se para antes de " + enLinea(d) + ": " + textoLinea(d.linea) + ".");
    else if (v === "step") partes.push(d && ant && d.funcion !== ant.funcion ? "Como " + cod("next") + ", pero si la línea llama a una función del programa, entra en ella: ahora está en " + enLinea(d) + ", " + textoLinea(d.linea) + "." : "Ejecuta " + enLinea(ant) + " y se para en " + enLinea(d) + ".");
    else if (v === "finish") {
      const r = g.match(/Value returned is \$(\d+) = ([^\n]+)/);
      partes.push("Termina " + cod(ant ? ant.funcion : "") + " y vuelve a " + cod(d ? d.funcion : "") + (r ? ". gdb enseña lo que devuelve: " + cod(r[2]) + ", guardado como " + cod("$" + r[1]) : "") +
        ". Se para a mitad de la línea " + (d ? d.linea : "") + ": la llamada ya está hecha, pero el resto de la línea no.");
    } else if (v === "until" || v === "advance") partes.push("Sigue hasta " + enLinea(d) + ". " + (fin || senal || vigila || parada ? llega() : ""));
    else if (v === "print" || v === "output") partes.push(valor ? "Calcula " + cod(arg) + " con los valores de ahora: " + cod(valor[2].trim()) + ". gdb lo guarda como " + cod("$" + valor[1]) + ", para volver a usarlo." : "Calcula " + cod(arg) + ".");
    else if (v === "display") partes.push("Como " + cod("print") + ", pero gdb volverá a enseñar " + cod(arg) + " cada vez que se pare.");
    else if (v === "backtrace") partes.push("Enseña la pila de llamadas, de dentro afuera: " + (g.match(/^#\d+/gm) || []).length + " marcos. El " + cod("#0") + " es la función donde está parado; cada uno de los siguientes, quien la ha llamado, y desde qué línea.");
    else if (v === "frame" || v === "up" || v === "down") partes.push("Cambia de marco: las órdenes siguientes miran las variables de " + enLinea(d) + ", aunque el programa sigue parado en el " + cod("#0") + ".");
    else if (v === "info") partes.push(/^lo/.test(arg) ? "Enseña las variables locales del marco elegido, con sus valores de ahora." : /^ar/.test(arg) ? "Enseña los argumentos de la función del marco elegido." : /^b/.test(arg) ? "Enseña las paradas y vigilancias, y cuántas veces se ha parado en cada una." : /^fr/.test(arg) ? "Enseña el marco elegido por dentro: dónde está, quién lo llamó y dónde guarda la dirección de vuelta." : "Enseña " + cod(p.orden) + ".");
    else if (v === "delete") partes.push(arg ? "Quita la parada " + esc(arg) + "." : "Quita todas las paradas y vigilancias.");
    else if (v === "x") partes.push("Examina la memoria a partir de " + cod(arg.replace(/^\/\S+\s*/, "")) + ", sin mirar de qué tipo es, en el formato que le pidas.");
    else if (v === "ptype" || v === "whatis") partes.push("Dice de qué tipo es " + cod(arg) + ".");
    else if (v === "set") partes.push("Cambia " + cod(arg.replace(/^var(iable)?\s+/, "")) + " mientras el programa está parado: al seguir, el programa usará el valor nuevo.");
    else if (v === "kill") partes.push("Mata el programa. gdb sigue abierto.");
    else partes.push("Orden " + cod(p.orden) + ".");
    if (notas[k + 1]) partes.push(notas[k + 1]);
    return partes.join(" ");
  }

  function pinta() {
    pintaCodigo();
    pintaTerm();
    q(".gd-narr").innerHTML = narra();
    q(".gd-cuenta").textContent = k < 0 ? "0 de " + P.length : "orden " + (k + 1) + " de " + P.length;
    q(".atras").disabled = q(".inicio").disabled = k < 0;
    q(".sig").disabled = q(".todo").disabled = k >= P.length - 1;
  }
  q(".sig").onclick = () => { k = Math.min(k + 1, P.length - 1); pinta(); };
  q(".atras").onclick = () => { k = Math.max(k - 1, -1); pinta(); };
  q(".inicio").onclick = () => { k = -1; pinta(); };
  q(".todo").onclick = () => { k = P.length - 1; pinta(); };
  pinta();
}

export default { render };
