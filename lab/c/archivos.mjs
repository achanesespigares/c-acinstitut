// archivos.mjs · los archivos de un programa en C, como los maneja glibc 2.39 en Linux.
//
// Una carpeta (el «disco»: nombre → bytes), los descriptores del núcleo (cada uno con su posición) y los
// FILE de <stdio.h>, con su búfer:
//   · fopen pide a malloc el FILE (472 bytes: struct locked_FILE) y abre el descriptor más bajo libre
//     (el 3, el primero). Si no puede abrir, libera el FILE y devuelve NULL (errno: ENOENT…);
//   · el búfer (4096 bytes, el st_blksize de un archivo normal) se pide a malloc la primera vez que se
//     lee o se escribe, o en el primer fseek;
//   · lo que se escribe espera en el búfer; llega al disco al llenarse, con fflush, con fclose o al
//     terminar el programa (exit), pero no si el programa muere de una señal;
//   · una lectura llena el búfer con un read() de 4096 bytes desde la posición del descriptor; si read()
//     no trae nada, el FILE marca el final (_IO_EOF_SEEN);
//   · fclose escribe lo pendiente, cierra el descriptor y libera el búfer y después el FILE.
// stdin lee la entrada del programa (un archivo: también con un búfer de 4096 bytes, pedido a malloc
// en la primera lectura); stdout y stderr no tienen búfer (como en las trazas, con 2>&1).

export const TAM_FILE = 472;      // sizeof (struct locked_FILE) en glibc 2.39, x86-64
export const TAM_BUFER = 4096;    // st_blksize de un archivo normal (ext4, tmpfs)
const utf8 = new TextEncoder();

// un trozo del búfer como lo guarda rastro_gdb.py: texto si lo es, y si no, sus bytes
export function trozo(bytes) {
  if (!bytes.length) return "";
  const b = bytes.slice(0, 512);
  try {
    const t = new TextDecoder("utf-8", { fatal: true }).decode(b);
    if (![...t].some(c => c.charCodeAt(0) < 32 && c !== "\n" && c !== "\t")) return t;
  } catch (e) { /* no es texto */ }
  return { bytes: Array.from(b, x => x.toString(16).padStart(2, "0")).join("") };
}

export class Archivos {
  // ops: { malloc(n), free(p), salida(bytes), NoSoportado, Senal }
  constructor(ops, iniciales = [], entrada = "") {
    this.ops = ops;
    this.disco = new Map();
    for (const a of iniciales) {
      const bytes = a.bytes !== undefined ? Uint8Array.from(a.bytes.match(/../g) || [], h => parseInt(h, 16)) : utf8.encode(a.texto);
      this.disco.set(a.nombre, bytes);
    }
    this.fds = new Map();          // descriptor → { nombre, pos, anade }
    this.flujos = new Map();       // dirección del FILE → flujo
    this.errno = 0;
    this.entrada = utf8.encode(entrada || "");
    this.stdin = { std: "stdin", lee: true, escribe: false, fd: 0, buf: 0, rbuf: new Uint8Array(0), rpos: 0, wbuf: [], fin: false, error: false };
    this.posEntrada = 0;
  }

  // ── el núcleo: open, read, write, lseek, close ──
  abre(nombre, lee, escribe, trunca, crea, anade) {
    if (!this.disco.has(nombre)) {
      if (!crea) { this.errno = 2; return -1; }
      this.disco.set(nombre, new Uint8Array(0));
    } else if (trunca) this.disco.set(nombre, new Uint8Array(0));
    let fd = 3;
    while (this.fds.has(fd)) fd++;
    this.fds.set(fd, { nombre, pos: 0, anade });
    return fd;
  }
  lee(fd, n) {
    if (fd === 0) {   // la entrada del programa
      const out = this.entrada.slice(this.posEntrada, this.posEntrada + n);
      this.posEntrada += out.length;
      return out;
    }
    const d = this.fds.get(fd), datos = this.disco.get(d.nombre);
    const out = datos.slice(d.pos, d.pos + n);
    d.pos += out.length;
    return out;
  }
  escribeFd(fd, bytes) {
    if (fd === 1 || fd === 2) { this.ops.salida(bytes); return; }
    const d = this.fds.get(fd);
    let datos = this.disco.get(d.nombre);
    if (d.anade) d.pos = datos.length;
    const fin = Math.max(datos.length, d.pos + bytes.length);
    const nuevo = new Uint8Array(fin);
    nuevo.set(datos); nuevo.set(bytes, d.pos);
    this.disco.set(d.nombre, nuevo);
    d.pos += bytes.length;
  }

  // ── fopen y fclose ──
  fopen(nombre, modo) {
    if (nombre.includes("/")) throw new this.ops.NoSoportado("archivos fuera de la carpeta del programa");
    const m = modo.replace("b", "");
    if (m.includes("+")) throw new this.ops.NoSoportado("abrir un archivo para leer y escribir a la vez (" + modo + ")");
    if (!["r", "w", "a"].includes(m)) throw new this.ops.NoSoportado("el modo " + modo + " de fopen");
    const dir = this.ops.malloc(TAM_FILE);
    const fd = this.abre(nombre, m === "r", m !== "r", m === "w", m !== "r", m === "a");
    if (fd < 0) { this.ops.free(dir); return 0; }
    this.flujos.set(dir, { dir, nombre, fd, lee: m === "r", escribe: m !== "r", buf: 0, rbuf: new Uint8Array(0), rpos: 0, wbuf: [], fin: false, error: false, cerrado: false });
    return dir;
  }

  flujo(dir, para) {
    if (dir === "stdin") return this.stdin;
    if (dir === 0) throw new this.ops.Senal("SIGSEGV", { sinLinea: true });   // dentro de la biblioteca
    const f = this.flujos.get(dir);
    if (!f) throw new this.ops.NoSoportado(para + " con un FILE que no viene de fopen");
    if (f.cerrado) throw new this.ops.NoSoportado(para + " con un archivo ya cerrado (en el de verdad, el FILE ya está liberado)");
    return f;
  }

  fclose(dir) {
    const f = this.flujo(dir, "fclose");
    this.vacia(f);
    this.fds.delete(f.fd);
    if (f.buf) this.ops.free(f.buf);
    this.ops.free(f.dir);
    f.cerrado = true;
    return 0;
  }

  // al terminar el programa (exit o return de main): se escribe lo que esperaba en los búferes
  alSalir() { for (const f of this.flujos.values()) if (!f.cerrado) this.vacia(f); }

  // ── el búfer ──
  conBufer(f) { if (!f.buf) f.buf = this.ops.malloc(TAM_BUFER); }
  vacia(f) {   // fflush de lo escrito
    if (f.wbuf.length) { this.escribeFd(f.fd, Uint8Array.from(f.wbuf)); f.wbuf = []; }
  }
  // __underflow: llena el búfer de lectura; false si no queda nada (marca el final)
  llena(f) {
    this.conBufer(f);
    const datos = this.lee(f.fd, TAM_BUFER);
    f.rbuf = datos; f.rpos = 0;
    if (!datos.length) { f.fin = true; return false; }
    return true;
  }
  // un byte (o -1 al final), y devolverlo
  sig(f) {
    if (f.rpos >= f.rbuf.length && !this.llena(f)) return -1;
    return f.rbuf[f.rpos++];
  }
  mira(f) {
    if (f.rpos >= f.rbuf.length && !this.llena(f)) return -1;
    return f.rbuf[f.rpos];
  }

  // escribir (fprintf, fputs, fputc, fwrite): al búfer; si se llena, al disco por bloques
  escribe(dir, bytes) {
    if (dir === "stdout" || dir === "stderr") { this.ops.salida(bytes); return bytes.length; }
    const f = this.flujo(dir, "escribir");
    if (!f.escribe) { f.error = true; return 0; }
    this.conBufer(f);
    let resto = Array.from(bytes);
    const hueco = TAM_BUFER - f.wbuf.length;
    if (resto.length <= hueco) { f.wbuf.push(...resto); return bytes.length; }
    f.wbuf.push(...resto.slice(0, hueco)); resto = resto.slice(hueco);
    this.vacia(f);
    const bloques = resto.length - resto.length % TAM_BUFER;
    if (bloques) { this.escribeFd(f.fd, Uint8Array.from(resto.slice(0, bloques))); resto = resto.slice(bloques); }
    f.wbuf.push(...resto);
    return bytes.length;
  }

  // fread (_IO_file_xsgetn): del búfer; si hace falta más que un búfer entero, directo del disco
  fread(dir, n) {
    const f = this.flujo(dir, "fread");
    if (!f.lee) { f.error = true; return new Uint8Array(0); }
    this.conBufer(f);
    const out = [];
    let quiere = n;
    while (quiere > 0) {
      const hay = f.rbuf.length - f.rpos;
      if (quiere <= hay) { out.push(...f.rbuf.slice(f.rpos, f.rpos + quiere)); f.rpos += quiere; quiere = 0; break; }
      if (hay > 0) { out.push(...f.rbuf.slice(f.rpos)); f.rpos = f.rbuf.length; quiere -= hay; }
      if (quiere < TAM_BUFER) { if (!this.llena(f)) break; continue; }
      f.rbuf = new Uint8Array(0); f.rpos = 0;
      const cuantos = quiere - quiere % TAM_BUFER;
      const leidos = this.lee(f.fd, cuantos);
      if (!leidos.length) { f.fin = true; break; }
      out.push(...leidos); quiere -= leidos.length;
    }
    return Uint8Array.from(out);
  }

  fgets(dir, n) {
    const f = this.flujo(dir, "fgets");
    if (n <= 0) return null;
    const out = [];
    while (out.length < n - 1) {
      const c = this.sig(f);
      if (c < 0) break;
      out.push(c);
      if (c === 10) break;
    }
    if (!out.length) return null;
    return Uint8Array.from(out);
  }

  fgetc(dir) { const f = this.flujo(dir, "fgetc"); return this.sig(f); }
  ungetc(c, dir) {
    const f = this.flujo(dir, "ungetc");
    if (c < 0) return -1;
    if (f.rpos > 0 && f.rbuf[f.rpos - 1] === c) { f.rpos--; f.fin = false; return c; }
    throw new this.ops.NoSoportado("ungetc de un carácter distinto del que se leyó");
  }

  // fseek (_IO_new_file_seekoff), para los casos del libro
  fseek(dir, off, desde) {
    const f = this.flujo(dir, "fseek");
    const d = this.fds.get(f.fd);
    const tam = this.disco.get(d.nombre).length;
    if (f.escribe) {   // lo escrito va antes al disco
      this.vacia(f);
      d.pos = desde === 0 ? off : desde === 1 ? d.pos + off : tam + off;
      f.fin = false;
      return 0;
    }
    const exacto = f.rbuf.length === 0;   // must_be_exact: sin nada en el búfer
    const actual = d.pos - (f.rbuf.length - f.rpos);
    const destino = desde === 0 ? off : desde === 1 ? actual + off : tam + off;
    if (destino < 0) { this.errno = 22; return -1; }
    this.conBufer(f);
    // dentro de lo que ya hay en el búfer: solo se mueve. glibc solo lo mira si sabe su posición en el
    // archivo (fp->_offset), y no la sabe hasta el primer fseek: después de fopen vale _IO_pos_BAD
    const inicio = d.pos - f.rbuf.length;
    if (f.conOffset && f.rbuf.length && destino >= inicio && destino < d.pos) { f.rpos = destino - inicio; f.fin = false; return 0; }
    // si no, al principio de su bloque de 4096, y se lee hasta el destino
    const bloque = destino - destino % TAM_BUFER, delta = destino - bloque;
    d.pos = bloque;
    const leidos = delta ? this.lee(f.fd, exacto ? delta : TAM_BUFER) : new Uint8Array(0);
    if (leidos.length < delta) throw new this.ops.NoSoportado("fseek más allá del final de un archivo");
    f.rbuf = leidos; f.rpos = delta; f.fin = false; f.conOffset = true;
    return 0;
  }

  ftell(dir) {
    const f = this.flujo(dir, "ftell");
    const d = this.fds.get(f.fd);
    return d.pos - (f.rbuf.length - f.rpos) + f.wbuf.length;
  }

  // ── lo que enseña la traza ──
  estado(dir) {
    const f = this.flujos.get(dir);
    if (!f) return null;
    const base = f.nombre.split("/").pop();
    if (f.cerrado) return { nombre: base, cerrado: true };
    return { nombre: base, fd: f.fd, escribir: trozo(Uint8Array.from(f.wbuf)), leer: trozo(f.rbuf.slice(f.rpos)), fin: f.fin, posicion: this.fds.get(f.fd).pos };
  }

  carpeta() {
    return [...this.disco.keys()].sort().map(nombre => {
      const datos = this.disco.get(nombre);
      const x = { nombre, tam: datos.length };
      try {
        const t = new TextDecoder("utf-8", { fatal: true }).decode(datos.slice(0, 4096));
        if (t.includes("\0")) throw new Error("nulo");
        x.texto = t;
      } catch (e) {
        x.bytes = Array.from(datos.slice(0, 256), b => b.toString(16).padStart(2, "0")).join("");
      }
      return x;
    });
  }
}
