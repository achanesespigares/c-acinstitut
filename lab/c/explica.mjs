// explica.mjs · lo que dice GCC, en castellano.
//
// Lee los mensajes de GCC (los de verdad o los del intérprete, que son iguales letra a letra) y da, para
// cada error y cada aviso, su línea y una explicación corta para quien empieza: qué ha visto GCC, por qué
// importa y cómo se arregla. Las notas que acompañan a un mensaje («declared here», «call to 'free' here»,
// «include '<stdio.h>'…») se usan para decir dónde está lo otro.
//
// explica(mensajes) → [{ nivel: "error" | "aviso", linea, texto (HTML), flag }]
// Si un mensaje no está en el catálogo, la explicación lo dice («míralo en la terminal») y lleva sinExplicar:
// herramientas/conformidad.mjs comprueba que no pase con ninguno de los programas con que se prueba.

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const c = s => "<code>" + esc(s) + "</code>";
const tipo = t => c(t.replace(/^'|'$/g, "").replace(/' \{aka '(.*)'\}$/, " (o sea, $1)"));

// los mensajes, agrupados: cada error o aviso con sus notas y su corrección (la línea «%f» de GCC)
function lee(mensajes) {
  const out = [];
  let actual = null;
  for (const l of (mensajes || "").split("\n")) {
    let m = l.match(/^programa\.c:(\d+):(\d+): (warning|error|note): (.*?)(?: \[(-W[^\]]+)\])?$/);
    if (m) {
      const d = { tipo: m[3], linea: +m[1], col: +m[2], msg: m[4], flag: m[5] || null, notas: [], lineas: [] };
      if (d.tipo === "note" && actual) actual.notas.push(d);
      else { out.push(d); actual = d; }
      continue;
    }
    m = l.match(/programa\.c:(\d+):\(\.text\+[^)]*\): undefined reference to `(.*)'$/);
    if (m) { out.push(actual = { tipo: "error", linea: +m[1], msg: "undefined reference", nombre: m[2], notas: [], lineas: [] }); continue; }
    if (actual && /^\s+\|/.test(l)) (actual.notas.length ? actual.notas[actual.notas.length - 1] : actual).lineas.push(l.replace(/^\s+\|\s?/, ""));
  }
  return out;
}
// la corrección que propone GCC (la última línea bajo el ^ que es solo un formato, %f, %ld…)
const arreglo = d => { for (let i = d.lineas.length - 1; i >= 0; i--) { const t = d.lineas[i].trim(); if (/^%\S+$/.test(t)) return t; } return null; };
const nota = (d, re) => d.notas.find(n => re.test(n.msg));

export function explica(mensajes) {
  return lee(mensajes).map(d => {
    const texto = d.tipo === "error" ? error(d) : aviso(d);
    return { nivel: d.tipo === "error" ? "error" : "aviso", linea: d.linea, flag: d.flag, texto: texto || "GCC dice algo que el laboratorio todavía no sabe explicar: léelo en la terminal.", sinExplicar: !texto };
  });
}

function error(d) {
  let m;
  if (d.msg === "undefined reference")
    return `El enlazador no encuentra la función ${c(d.nombre)}: está declarada, pero no escrita en ninguna parte (o su nombre está mal escrito en algún sitio). GCC ha traducido el programa, pero no puede montarlo.`;
  if ((m = d.msg.match(/^implicit declaration of function '(.+?)'(?:; did you mean '(.+?)'\?)?$/))) {
    const inc = nota(d, /^include '<(.+?)>'/);
    if (inc) return `Usas ${c(m[1])}, pero no has incluido su cabecera: añade ${c("#include <" + inc.msg.match(/^include '<(.+?)>'/)[1] + ">")} al principio. Sin ella, GCC no sabe cómo es ${c(m[1])} y no crea el programa.`;
    return `Llamas a ${c(m[1])}, pero GCC no conoce ninguna función con ese nombre.` + (m[2] ? ` ¿Querías escribir ${c(m[2])}?` : " Escríbela antes de usarla, o declárala arriba.");
  }
  if ((m = d.msg.match(/^'(.+?)' undeclared(?: here)? \(.*?\)(?:; did you mean '(.+?)'\?)?$/)))
    return `Usas ${c(m[1])}, pero no está declarada en ninguna parte.` + (m[2] ? ` ¿Querías escribir ${c(m[2])}?` : " Declárala antes de usarla, con su tipo.");
  if ((m = d.msg.match(/^'(.+?)' is a pointer; did you mean to use '->'\?$/)))
    return `${c(m[1])} es un puntero, no un struct: para llegar a un campo del struct al que apunta se escribe ${c(m[1] + "->campo")} (que es ${c("(*" + m[1] + ").campo")}), no ${c(m[1] + ".campo")}.`;
  if ((m = d.msg.match(/^expected ',' or ';' before (.+)$/)))
    return `Falta el ${c(";")} que cierra la declaración de la línea anterior. GCC lo nota al llegar a ${c(m[1].replace(/ token$/, "").replace(/^'(.*)'$/, "$1"))} y, para seguir, se salta todo hasta el siguiente ${c(";")}: lo que hay ahí no lo lee (por eso puede decir luego que una variable no se usa).`;
  if ((m = d.msg.match(/^expected '(.+?)' (?:before (.+)|at end of input)$/))) {
    const ante = m[2] ? m[2].replace(/ token$/, "").replace(/^'(.*)'$/, "$1") : null;
    return m[1] === ";" ? `Falta un ${c(";")} al final de esta línea: cada sentencia acaba en uno. GCC lo nota al ver lo que viene detrás` + (ante ? ` (${/constant$/.test(ante) ? esc(ante) : c(ante)})` : "") + ", y te propone dónde ponerlo." : `Falta un ${c(m[1])}.`;
  }
  if ((m = d.msg.match(/^invalid operands to binary (\S+)/)))
    return `No se puede usar ${c(m[1])} con estos dos valores (por ejemplo, dos structs no se comparan con ${c("==")}: hay que comparar campo a campo).`;
  return null;
}

function aviso(d) {
  let m;
  const msg = d.msg;
  switch (d.flag) {
    case "-Wunused-variable":
      if ((m = msg.match(/^unused variable '(.+?)'$/))) return `Declaras ${c(m[1])} y no la usas nunca. O sobra, o te has olvidado de usarla.`;
      if ((m = msg.match(/^'(.+?)' defined but not used$/))) return `${c(m[1])} es ${c("static")} y nadie la usa en todo el archivo.`;
      break;
    case "-Wunused-function":
      if ((m = msg.match(/^'(.+?)' defined but not used$/))) return `La función ${c(m[1])} es ${c("static")} (solo se ve en este archivo) y nadie la llama.`;
      break;
    case "-Wunused-but-set-variable":
      if ((m = msg.match(/^variable '(.+?)' set but not used$/))) return `Le das valor a ${c(m[1])}, pero nunca lo lees: ese trabajo no sirve para nada. ¿Te falta usarla en algún sitio?`;
      break;
    case "-Wunused-parameter":
      if ((m = msg.match(/^unused parameter '(.+?)'$/))) return `La función no usa su parámetro ${c(m[1])}. Si tiene que estar (porque otra función espera esa forma), escribe ${c("(void) " + m[1] + ";")} para decir que es a propósito.`;
      break;
    case "-Wunused-but-set-parameter":
      if ((m = msg.match(/^parameter '(.+?)' set but not used$/))) return `La función cambia su parámetro ${c(m[1])}, pero nunca lo lee: recuerda que es una copia, y el cambio no llega a quien la llamó.`;
      break;
    case "-Wformat=": {
      if ((m = msg.match(/^format '(.+?)' expects argument of type '(.+?)', but argument (\d+) has type (.+)$/))) {
        const fix = arreglo(d);
        const espera = m[2], tiene = m[4].replace(/^'|'$/g, "").replace(/' \{aka '.*$/, "");
        if (/\*$/.test(espera) && !/\*$/.test(tiene) && !/\[/.test(tiene))
          return `${c(m[1])} pide la dirección de una variable (${c(espera)}), y le das su valor (${tipo(m[4])}). ${c("scanf")} necesita saber dónde guardar lo que lee: escribe ${c("&")} delante del nombre.`;
        return `El ${c(m[1])} espera un ${c(espera)}, pero el argumento ${m[3]} es un ${tipo(m[4])}. Los bytes se leerán como si fueran de otro tipo y saldrá un valor sin sentido.` + (fix ? ` Para un ${tipo(m[4])} el formato es ${c(fix)}.` : "");
      }
      if ((m = msg.match(/^format '(.+?)' expects a matching '(.+?)' argument$/))) return `Hay un ${c(m[1])} sin su argumento: se escribirá lo que haya en un sitio que no le has dado. Añade el valor detrás del formato.`;
      if ((m = msg.match(/^unknown conversion type character '(.+?)' in format$/))) return `${c("%" + m[1])} no es ningún formato. Los habituales: ${c("%d")} (int), ${c("%f")} (double), ${c("%c")} (char), ${c("%s")} (texto), ${c("%p")} (dirección).`;
      break;
    }
    case "-Wformat-extra-args": return "Le pasas más valores que formatos con % tiene el texto: los que sobran no se escriben. ¿Falta algún %d?";
    case "-Wformat-security": return `El formato no es un texto fijo entre comillas: si el texto llevara un ${c("%")}, se tomaría como formato. Escribe ${c('printf("%s", texto)')}.`;
    case "-Wformat-truncation=": {
      const n = nota(d, /output \d+ bytes into a destination of size \d+/);
      const k = n && n.msg.match(/output (\d+) bytes into a destination of size (\d+)/);
      return `${c("snprintf")} no se sale del array, pero el texto no cabe y se corta` + (k ? `: necesita ${k[1]} bytes (con el ${c("\\0")}) y hay ${k[2]}.` : ".");
    }
    case "-Wparentheses":
      if (msg === "suggest parentheses around assignment used as truth value")
        return `En la condición hay un ${c("=")} (dar valor), no un ${c("==")} (comparar). La condición vale lo que asignas y, de paso, cambia la variable. Si querías comparar, escribe ${c("==")}.`;
      if (msg === "suggest parentheses around '&&' within '||'") return `${c("&&")} va antes que ${c("||")}, como la multiplicación antes que la suma. Pon paréntesis para que se vea qué quieres decir.`;
      if ((m = msg.match(/^suggest parentheses around '(.)' inside '(.+?)'$/))) return `${c(m[1])} va antes que ${c(m[2])}: ${c("a " + m[1] + " b " + m[2] + " 1")} es ${c("(a " + m[1] + " b) " + m[2] + " 1")}. Pon paréntesis para que se vea qué quieres decir.`;
      if ((m = msg.match(/^suggest parentheses around comparison in operand of '(.)'$/))) return `La comparación va antes que ${c(m[1])}: ${c("x " + m[1] + " 1 == 0")} es ${c("x " + m[1] + " (1 == 0)")}. Seguramente querías ${c("(x " + m[1] + " 1) == 0")}.`;
      if (msg === "comparisons like 'X<=Y<=Z' do not have their mathematical meaning") return `${c("a < b < c")} no es lo de matemáticas: primero calcula ${c("a < b")} (que vale 0 o 1) y lo compara con ${c("c")}. Escribe ${c("a < b && b < c")}.`;
      break;
    case "-Wbool-compare":
      if ((m = msg.match(/^comparison of constant '(.+?)' with boolean expression is always (true|false)$/))) return `A la izquierda hay algo que solo vale 0 o 1, y lo comparas con ${c(m[1])}: siempre da ${m[2] === "true" ? "verdadero" : "falso"}.`;
      break;
    case "-Wlogical-not-parentheses": return `El ${c("!")} solo se aplica a lo que tiene pegado: ${c("!x == 5")} es ${c("(!x) == 5")}. Si querías negar la comparación, escribe ${c("x != 5")}.`;
    case "-Wsign-compare":
      if ((m = msg.match(/^comparison of integer expressions of different signedness: (.+?) and (.+)$/)))
        return `Comparas un número con signo y otro sin signo (${tipo(m[1])} y ${tipo(m[2])}). C convierte el que tiene signo en uno sin signo, y un negativo pasa a ser enorme: ${c("-1 < 1u")} da falso. Usa el mismo tipo en los dos lados (por ejemplo, ${c("size_t i")} en el bucle).`;
      break;
    case "-Wtype-limits": return "Un número sin signo nunca es negativo, así que esta comparación da siempre lo mismo. Si puede ser negativo, usa un tipo con signo.";
    case "-Waddress": return `${c("==")} con un texto compara direcciones (dónde está guardado cada uno), no letras. Para comparar textos, ${c('strcmp(s, "hola") == 0')} (de ${c("<string.h>")}).`;
    case "-Wshift-count-overflow": return "Desplazas más bits de los que tiene el tipo (32 en un int): C no dice qué sale.";
    case "-Wshift-count-negative": return "Desplazas un número negativo de bits: C no dice qué sale.";
    case "-Wdiv-by-zero": return `Divides entre cero. Al ejecutarlo, el procesador lo detecta y el programa muere con ${c("SIGFPE")}.`;
    case "-Wsizeof-pointer-div": return `${c("sizeof(p) / sizeof(p[0])")} solo cuenta elementos si ${c("p")} es un array. Aquí es un puntero: ${c("sizeof")} da lo que ocupa el puntero (8 bytes), no el array al que apunta. Guarda el número de elementos en una variable.`;
    case "-Wsizeof-array-argument": return `En un parámetro, ${c("int v[]")} es en realidad un puntero (${c("int *v")}): ${c("sizeof(v)")} da 8, no el tamaño del array. Pasa el número de elementos como otro parámetro.`;
    case "-Wreturn-local-addr": return "Devuelves la dirección de una variable local. Al salir de la función su marco desaparece de la pila, y quien la llamó se queda con un puntero a memoria que se reutilizará.";
    case "-Woverflow":
      if ((m = msg.match(/from '(.+?)' to '(.+?)' changes value from '(.+?)' to '(.+?)'$/))) return `${c(m[3])} no cabe en un ${c(m[2])}: se guarda ${c(m[4])}.`;
      break;
    case "-Wabsolute-value": return `${c("abs")} es para enteros: con un real le quita los decimales antes. Para reales, ${c("fabs")} (de ${c("<math.h>")}).`;
    case "-Wchar-subscripts": return `El índice es un ${c("char")}. Puede ser negativo (las letras con tilde lo son en UTF-8), y entonces te sales del array por delante. Conviértelo a ${c("unsigned char")}.`;
    case "-Wmissing-field-initializers":
      if ((m = msg.match(/^missing initializer for field '(.+?)' of '(.+?)'$/))) return `Das menos valores que campos tiene ${c(m[2])}: ${c(m[1])} (y los que le siguen) quedan a 0. Si es lo que quieres, nómbralos (${c(".campo = valor")}) o da todos.`;
      break;
    case "-Wswitch":
      if ((m = msg.match(/^enumeration value '(.+?)' not handled in switch$/))) return `El ${c("switch")} no tiene ${c("case " + m[1] + ":")} ni ${c("default:")}: con ese valor no hace nada.`;
      break;
    case "-Wmisleading-indentation": return `Sin llaves, el ${c(msg.match(/'(.+?)'/)?.[1] || "if")} solo manda en la primera sentencia. La siguiente está sangrada como si también, pero se ejecuta siempre. Si van juntas, ponlas entre ${c("{ }")}.`;
    case "-Wempty-body": return `El ${c(";")} justo detrás de ${c("if (…)")} es todo el cuerpo del if: no hace nada, y lo de debajo se ejecuta siempre. Quita ese ${c(";")}.`;
    case "-Wunused-value": return `Esta sentencia calcula algo y lo tira: no hace nada. ¿Querías dar un valor con ${c("=")} (y escribiste ${c("==")})?`;
    case "-Wint-in-bool-context": return `En una condición hay un ${c("<<")} (desplazar bits). Seguramente querías ${c("<")} (menor que).`;
    case "-Wsequence-point":
      if ((m = msg.match(/^operation on '(.+?)' may be undefined$/))) return `${c(m[1])} cambia y se vuelve a usar en la misma expresión, sin un orden fijado: C no dice qué se hace antes, y cada compilador puede dar otra cosa. Sepáralo en dos sentencias.`;
      break;
    case "-Wunterminated-string-initialization": return `El texto ocupa todo el array y no queda sitio para el ${c("\\0")} del final: ya no es una cadena de C, y ${c("printf(\"%s\")")} o ${c("strlen")} seguirán leyendo más allá. Haz el array un byte más grande (o no le pongas tamaño).`;
    case "-Wimplicit-fallthrough=": {
      const aqui = nota(d, /^here$/);
      return `Este ${c("case")} no acaba en ${c("break")}: el programa sigue con el siguiente` + (aqui ? ` (línea ${aqui.linea})` : "") + `. Si es a propósito, escribe ${c("/* fall through */")} justo antes; si no, falta un ${c("break;")}.`;
    }
    case "-Wreturn-type": return `La función promete devolver un valor, pero puede llegar a su ${c("}")} sin pasar por un ${c("return")}: quien la llame recibirá un valor sin sentido. Mira qué pasa en el camino que no devuelve nada.`;
    case "-Wuninitialized": {
      const n = msg.match(/^'(.+?)'/)?.[1];
      return `Lees ${c(n)} antes de darle valor. Tiene lo que hubiera antes en esa memoria (en el laboratorio, ${c("¿?")}), distinto en cada máquina.`;
    }
    case "-Wmaybe-uninitialized": {
      const n = msg.match(/^'(.+?)'/)?.[1];
      return `Por algún camino (si no se cumple un ${c("if")}, si el bucle no da ninguna vuelta…) ${c(n)} se lee sin haber recibido valor. Dale un valor al declararla.`;
    }
    case "-Wuse-after-free": {
      const n = msg.match(/^pointer '(.+?)'/)?.[1], f = nota(d, /^call to 'free' here$/);
      return `Usas ${c(n)} después de ${c("free")}` + (f ? ` (línea ${f.linea})` : "") + `: esa memoria ya no es tuya, y ${c("malloc")} puede habérsela dado a otro. ` + (/may be/.test(msg) ? "Pasa por algún camino, no siempre. " : "") + `Después de ${c("free(" + n + ")")}, pon ${c(n + " = NULL;")}.`;
    }
    case "-Wstringop-overflow=": {
      const k = msg.match(/writing (\d+) bytes? into a region of size (\d+)/), dst = nota(d, /^destination object '(.+?)'/);
      const nombre = dst && dst.msg.match(/^destination object '(.+?)'/)[1];
      return `El texto no cabe: hay que escribir ${k ? k[1] : "más"} bytes (con el ${c("\\0")}) en ${nombre ? c(nombre) : "un array"}, que tiene ${k ? k[2] : "menos"}. Se escribe fuera del array y se pisa lo que haya al lado (el canario, otras variables). Haz el array más grande.`;
    }
    case "-Wfree-nonheap-object":
      if ((m = msg.match(/^'free' called on unallocated object '(.+?)'$/))) return `${c("free")} es solo para lo que dio ${c("malloc")}, y ${c(m[1])} es una variable normal (vive en la pila). Al ejecutarlo, glibc lo detecta y el programa muere.`;
      break;
    case "-Winfinite-recursion": return `La función se llama a sí misma siempre, sin un caso que la pare: cada llamada pone otro marco en la pila, hasta que se acaba y el programa muere con ${c("SIGSEGV")}. Falta el caso base (un ${c("if")} que devuelva sin volver a llamarse).`;
    case "-Wfloat-conversion": case "-Wconversion": case "-Wsign-conversion":
      if ((m = msg.match(/^conversion (?:to '(.+?)' )?from '(.+?)' to '(.+?)' (?:may change|changes) (?:value|the sign of the result)/))) return `Pasas un ${c(m[2])} a un ${c(m[3])}, y el valor puede cambiar por el camino (se pierden los decimales, o no cabe, o cambia el signo). Si es a propósito, escríbelo con un cast: ${c("(" + m[3] + ") valor")}.`;
      break;
    case "-Wbuiltin-declaration-mismatch":
      if ((m = msg.match(/built-in function '(.+?)'/))) return `Como no has incluido la cabecera, GCC supone cómo es ${c(m[1])}, y se equivoca: con el ${c("#include")} que falta, se arregla también esto.`;
      break;
    case null:
      if ((m = msg.match(/^initializer-string for array of '.+?' is too long \((\d+) chars into (\d+) available\)$/))) return `El texto (${m[1]} bytes, con el ${c("\\0")}) no cabe en el array (${m[2]}): se corta.`;
      break;
  }
  return null;
}
