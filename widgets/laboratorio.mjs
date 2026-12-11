// laboratorio.mjs · el laboratorio del libro (AC Institut · anywidget)
// Un editor de C que se ejecuta en el navegador con el intérprete propio del libro (lab/c/interprete.mjs)
// y se enseña con el mismo visualizador de los capítulos (traza-c.mjs). El intérprete se comprueba con
// las trazas de GCC 15 + gdb (herramientas/conformidad.mjs): lo que no sabe hacer, lo dice y se para.
const ESTILOS = `
.lab{ --acento:#7A1F36; --suave:#F6F0EE; --banda:#6B6B6B; --fila:#D4D4D4; --fondo:#F4F4F4; --sub:#333; --tinta:#111;
  --titulo:"Montserrat","Helvetica Neue",Arial,sans-serif; --texto:"Arimo","Liberation Sans",Arial,sans-serif;
  --mono:"IBM Plex Mono",ui-monospace,Menlo,monospace;
  font:400 15px/1.55 var(--texto); color:var(--tinta); display:flex; flex-direction:column; gap:14px;
  padding:16px; border:1px solid var(--fila); border-radius:10px; margin:1.25rem 0; background:#fff; }
.lab *{ box-sizing:border-box; min-width:0; }
.lab p{ margin:0; }
.lab-cab{ display:flex; justify-content:space-between; align-items:baseline; gap:10px; flex-wrap:wrap; }
.lab-tit{ font:700 18px/1.2 var(--titulo); }
.lab-etq{ font:600 10.5px/1 var(--titulo); letter-spacing:.1em; text-transform:uppercase; color:var(--acento);
  border:1.5px solid var(--acento); border-radius:6px; padding:5px 8px; }
.lab label{ font:600 11px/1.2 var(--titulo); letter-spacing:.08em; text-transform:uppercase; color:var(--banda); display:block; margin-bottom:4px; }
.lab select{ width:100%; font:400 15px/1.3 var(--texto); padding:8px; border:1.5px solid var(--fila); border-radius:6px; background:#fff; }
.lab textarea{ width:100%; min-height:16em; font:400 14px/1.6 var(--mono); padding:10px 12px; border:2px solid var(--tinta);
  border-radius:0; background:var(--fondo); color:var(--tinta); resize:vertical; tab-size:4; white-space:pre; overflow:auto; }
.lab textarea.lab-ent{ min-height:4.8em; }
.lab-carpeta{ color:var(--sub); font-size:14px; margin-top:4px !important; }
.lab-carpeta:empty{ display:none; }
.lab-mandos{ display:flex; gap:8px; flex-wrap:wrap; align-items:center; }
.lab button{ font:600 14px/1 var(--titulo); padding:10px 14px; border-radius:6px; border:1.5px solid var(--tinta); background:#fff; color:var(--tinta); cursor:pointer; }
.lab button.pri{ background:var(--acento); border-color:var(--acento); color:#fff; }
.lab button:disabled{ opacity:.5; cursor:default; }
.lab a.fuera{ font:500 14px/1.3 var(--texto); color:var(--acento); }
.lab-estado{ color:var(--sub); font-size:14px; }
.lab-conf{ color:var(--sub); font-size:14px; border-left:4px solid var(--acento); padding:2px 0 2px 12px; }
.lab-conf:empty{ display:none; }
.lab-aviso{ border-left:4px solid #B8862B; background:#FBF0D5; padding:8px 12px; font-size:14.5px; }
.lab-aviso.para{ border-left-color:var(--acento); background:var(--suave); }
.lab-salida:empty{ display:none; }
.lab-gcc{ border:1.5px solid var(--tinta); border-radius:0; background:#fff; margin-bottom:14px; }
.lab-gcc-cab{ font:600 12px/1 var(--titulo); letter-spacing:.08em; text-transform:uppercase; background:var(--tinta); color:#fff; padding:9px 12px; }
.lab-gcc ul{ list-style:none; margin:0; padding:4px 12px 2px; }
.lab-gcc li{ padding:10px 0; border-bottom:1px dashed #C9C9C9; font-size:15px; line-height:1.5; }
.lab-gcc li:last-child{ border-bottom:0; }
.lab-gcc-l{ font:600 13px/1 var(--titulo); margin-right:8px; white-space:nowrap; }
.lab-gcc-t{ font:600 11px/1 var(--titulo); letter-spacing:.06em; text-transform:uppercase; padding:3px 6px; border-radius:3px; margin-right:8px; color:#fff; background:#B8862B; white-space:nowrap; }
.lab-gcc li.error .lab-gcc-t{ background:var(--acento); }
.lab-gcc code{ font-size:.92em; background:var(--fondo); padding:0 3px; }
.lab-gcc-pie{ color:var(--sub); font-size:14px; padding:0 12px 10px; margin:0; }
`;

const PLANTILLA = `
<div class="lab-cab"><p class="lab-tit">C en el navegador</p><span class="lab-etq">Laboratorio</span></div>
<div><label for="lab-ej">Empieza por un ejemplo del libro</label><select id="lab-ej" class="lab-ej"><option>Cargando…</option></select></div>
<div><label for="lab-cod">Tu programa</label><textarea id="lab-cod" class="lab-cod" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></div>
<div><label for="lab-ent">Entrada · lo que teclea quien lo usa (scanf, fgets…)</label><textarea id="lab-ent" class="lab-ent" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
  <p class="lab-carpeta"></p></div>
<div class="lab-mandos"><button class="pri lab-ejecuta">Ejecutar ▶</button><button class="lab-restaura">Volver al ejemplo</button>
  <a class="fuera lab-nube" target="_blank" rel="noopener">Ábrelo con GCC 15.2 en Compiler Explorer ↗</a></div>
<p class="lab-conf"></p>
<p class="lab-estado" aria-live="polite"></p>
<div class="lab-salida"></div>
`;

const CAPITULOS = ["Compilar", "Variables", "Expresiones", "Decidir", "Funciones", "Punteros", "Arrays", "Cadenas", "struct",
  "malloc", "Listas", "Pilas", "Árboles", "Hash", "qsort", "Archivos", "El ejecutable", "Bits", "Indefinido", "La pila",
  "El optimizador", "gdb", "Sanitizers", "Pruebas", "Rendimiento", "Palabras", "Tu malloc"];

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const base = new URL("../", import.meta.url);

// Compiler Explorer abre un estado codificado en la dirección (/clientstate/<base64>), con GCC 15.2 y
// las mismas opciones que el libro, compilando y ejecutando
function enLaNube(codigo, entrada = "") {
  const estado = { sessions: [{ id: 1, language: "c", source: codigo,
    compilers: [{ id: "cg152", options: "-Wall -Wextra -g -O0" }],
    executors: [{ arguments: "", stdin: entrada, compiler: { id: "cg152", libs: [], options: "-Wall -Wextra -g -O0" } }] }] };
  const json = JSON.stringify(estado).replace(/[\u007F-￿]/g, c => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
  return "https://godbolt.org/clientstate/" + encodeURIComponent(btoa(json));
}

let motor = null;   // el intérprete y el visualizador, que se cargan una vez
async function cargaMotor() {
  if (motor) return motor;
  const [interprete, traza, gcc] = await Promise.all([import(new URL("lab/c/interprete.mjs", base).href), import(new URL("lab/traza-c.mjs", base).href),
    import(new URL("lab/c/explica.mjs", base).href)]);
  await interprete.prepara(new URL("lab/vendor/", base).href);
  motor = { ...interprete, dibuja: traza.dibuja, explica: gcc.explica };
  return motor;
}

function render({ model, el }) {
  const C = model.get("config") || {};
  el.innerHTML = "<style>" + ESTILOS + '</style><div class="lab">' + PLANTILLA + "</div>";
  const q = s => el.querySelector(s);
  const sel = q(".lab-ej"), cod = q(".lab-cod"), ent = q(".lab-ent"), estado = q(".lab-estado"), salida = q(".lab-salida");
  const guarda = () => { try { localStorage.setItem("lab-c-codigo", cod.value); localStorage.setItem("lab-c-entrada", ent.value); localStorage.setItem("lab-c-ejemplo", sel.value); } catch (e) { /* sin almacenamiento */ } };
  const nube = () => { q(".lab-nube").href = enLaNube(cod.value, ent.value); };
  // cada ejemplo trae su código, su entrada y los archivos de su carpeta (los del primer paso de la traza)
  let ejemplos = {};
  let carpeta = [];
  const ponCarpeta = archivos => {
    carpeta = archivos || [];
    q(".lab-carpeta").textContent = carpeta.length ? "En la carpeta del programa: " + carpeta.map(a => a.nombre).join(", ") + "." : "";
  };

  // el tabulador escribe cuatro espacios en vez de salir del editor
  cod.addEventListener("keydown", e => {
    if (e.key !== "Tab" || e.shiftKey) return;
    e.preventDefault();
    const a = cod.selectionStart, b = cod.selectionEnd;
    cod.value = cod.value.slice(0, a) + "    " + cod.value.slice(b);
    cod.selectionStart = cod.selectionEnd = a + 4;
  });
  cod.addEventListener("input", () => { guarda(); nube(); });
  ent.addEventListener("input", () => { guarda(); nube(); });

  // mientras llega un ejemplo, no se puede ejecutar (se ejecutaría el anterior); si se pide otro, el viejo no cuenta
  let pedido = 0;
  async function ponEjemplo(id, soloCarpeta = false) {
    const este = ++pedido, boton = q(".lab-ejecuta");
    if (!ejemplos[id]) {
      boton.disabled = true;
      estado.textContent = "Cargando el ejemplo…";
      try {
        const t = await (await fetch(new URL("datos/trazas/" + id + ".json", base))).json();
        ejemplos[id] = { codigo: t.codigo, entrada: t.entrada || "", archivos: (t.pasos && t.pasos[0] && t.pasos[0].archivos) || [] };
      } finally { if (este === pedido) { boton.disabled = false; estado.textContent = ""; } }
    }
    if (este !== pedido) return;
    ponCarpeta(ejemplos[id].archivos);
    if (soloCarpeta) return;
    cod.value = ejemplos[id].codigo;
    ent.value = ejemplos[id].entrada;
    salida.innerHTML = "";
    estado.textContent = "";
    guarda(); nube();
  }
  sel.addEventListener("change", () => ponEjemplo(sel.value));
  q(".lab-restaura").addEventListener("click", () => ponEjemplo(sel.value));

  q(".lab-ejecuta").addEventListener("click", async () => {
    const boton = q(".lab-ejecuta");
    boton.disabled = true;
    estado.textContent = "Ejecutando…";
    try {
      const m = await cargaMotor();
      let traza;
      try {
        traza = m.ejecuta(cod.value, { entrada: ent.value || undefined, archivos: carpeta });
      } catch (e) {
        if (!(e instanceof m.NoSoportado)) throw e;
        // algo que el intérprete no sabe ni siquiera leer: no hay traza
        salida.innerHTML = '<p class="lab-aviso para">El laboratorio todavía no sabe hacer <b>' + esc(e.message) + "</b>" +
          (e.linea ? " (línea " + e.linea + ")" : "") + ". No se inventa el resultado: ejecútalo con GCC en Compiler Explorer (el enlace de arriba) o en tu ordenador.</p>";
        estado.textContent = "";
        return;
      }
      salida.innerHTML = "";
      const avisos = [];
      if (traza.noSoportado) avisos.push(["para", "Se ha parado en la línea " + traza.noSoportado.linea + ": todavía no sabe hacer <b>" + esc(traza.noSoportado.que) +
        "</b>. Hasta ahí, lo enseña; lo demás, ejecútalo con GCC en Compiler Explorer o en tu ordenador."]);
      for (const a of traza.avisos || []) avisos.push(["", esc(a)]);
      // las variables de todos los pasos (pila y globales), con sus elementos y campos
      const todas = p => [...p.pila.flatMap(f => f.variables), ...(p.globales || [])];
      const alguna = (vs, prueba) => vs.some(v => prueba(v) || alguna([...(v.elementos || []), ...(v.campos || [])], prueba));
      const pasos = traza.compilacion.ok ? traza.pasos : [];
      if (pasos.some(p => alguna(todas(p), v => v.sinValor && !v.sinDireccion && !v.elementos && !v.campos)))
        avisos.push(["", "<b>¿?</b> es memoria que el programa aún no ha escrito. En el de verdad tendría restos de antes, distintos en cada ejecución; el laboratorio no se los inventa."]);
      if (pasos.some(p => alguna(todas(p), v => v.sinDireccion)))
        avisos.push(["", "Un puntero a función sale como <b>¿?</b> con la función a la que apunta. En el de verdad guarda la dirección del código máquina de esa función, que depende de cómo la compile GCC; el laboratorio no genera ese código y no se inventa la dirección."]);
      for (const [cl, t] of avisos) salida.insertAdjacentHTML("beforeend", '<p class="lab-aviso ' + cl + '">' + t + "</p>");
      // lo que dice GCC (errores y avisos), explicado en castellano, línea a línea
      const dichos = m.explica(traza.compilacion.mensajes).sort((a, b) => a.linea - b.linea);   // en el orden del programa
      if (dichos.length) {
        const errores = dichos.some(d => d.nivel === "error");
        salida.insertAdjacentHTML("beforeend", '<div class="lab-gcc"><div class="lab-gcc-cab">Lo que dice GCC, en castellano</div><ul>' +
          dichos.map(d => '<li class="' + d.nivel + '"><span class="lab-gcc-l">Línea ' + d.linea + '</span><span class="lab-gcc-t">' + d.nivel + "</span>" + d.texto + "</li>").join("") +
          '</ul><p class="lab-gcc-pie">' + (errores
            ? "Con un error, GCC no crea el programa: no hay nada que ejecutar hasta que lo arregles. Empieza por el primero: a veces los demás vienen de él."
            : "Un aviso no para a GCC: el programa se crea y se ejecuta igual. Pero casi siempre señala un error de verdad. El mensaje original está en la terminal.") + "</p></div>");
      }
      const caja = document.createElement("div");
      salida.appendChild(caja);
      m.dibuja(caja, { titulo: "Tu programa", etiqueta: "Intérprete del libro", idea: C.idea || "" }, traza);
      estado.textContent = traza.compilacion.ok ? traza.pasos.length + " pasos." : "";
    } catch (e) {
      estado.textContent = "";
      salida.innerHTML = '<p class="lab-aviso para">El laboratorio ha fallado (' + esc(e.message) + "). Ejecútalo con GCC en Compiler Explorer o en tu ordenador.</p>";
    } finally {
      boton.disabled = false;
    }
  });

  // los ejemplos: los programas de los capítulos que el intérprete ya hace igual que GCC, paso a paso
  return fetch(new URL("lab/conformidad.json", base))
    .then(r => r.json())
    .then(async c => {
      q(".lab-conf").textContent = c.coincide.length === c.total
        ? "Hoy el intérprete da la misma traza que GCC 15 y gdb, paso a paso, en los " + c.total + " programas del libro" +
          (c.avisos && c.avisos.coincide.length === c.avisos.total ? ", y al compilar da los mismos errores y avisos que GCC, letra a letra, en " + (c.total + c.avisos.total) + " programas" : "") +
          ". Con los tuyos, si llega a algo que aún no sabe hacer, se para y lo dice."
        : "Hoy el intérprete da la misma traza que GCC 15 y gdb, paso a paso, en " + c.coincide.length + " de los " + c.total +
          " programas del libro. En los demás se para donde llega a algo que aún no sabe hacer, y lo dice.";
      sel.innerHTML = c.coincide.map(id => {
        const n = Number(id.slice(0, 2));
        return '<option value="' + esc(id) + '">' + n + " · " + esc(CAPITULOS[n - 1] || "") + " · programa " + esc(id.split("-").pop()) + "</option>";
      }).join("");
      let guardado = null, entrada = null, ej = null;
      try { guardado = localStorage.getItem("lab-c-codigo"); entrada = localStorage.getItem("lab-c-entrada"); ej = localStorage.getItem("lab-c-ejemplo"); } catch (e) { /* sin almacenamiento */ }
      if (ej && c.coincide.includes(ej)) sel.value = ej;
      if (guardado) { cod.value = guardado; ent.value = entrada || ""; nube(); await ponEjemplo(sel.value, true); } else await ponEjemplo(sel.value);
    })
    .catch(() => { sel.innerHTML = "<option>No se han podido cargar los ejemplos</option>"; });
}

export default { render };
