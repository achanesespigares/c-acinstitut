// monton.mjs · el montón de glibc 2.39 (malloc, calloc, realloc, free), con sus mismas direcciones.
//
// Copia lo que hace ptmalloc en un programa de un hilo, para los tamaños pequeños del libro:
//   · cada bloque es un «trozo» (chunk): 8 bytes de cabecera con su tamaño, que es la petición más 8,
//     redondeada a 16, y 32 como mínimo (request2size). El primero empieza en 0x555555559290, después
//     de la tcache_perthread_struct (0x290 bytes), así que el primer bloque es 0x5555555592a0;
//   · free mete el trozo en la tcache de su tamaño (hasta 7, la última primero), y si está llena, en su
//     fastbin (hasta 0x80); malloc saca primero de la tcache y si no, de la fastbin (y pasa los demás
//     de esa fastbin a la tcache) o corta un trozo nuevo del «top», el final del montón;
//   · calloc no mira la tcache (va directo a _int_malloc) y devuelve ceros;
//   · realloc encoge en el sitio, crece en el sitio si detrás está el top, o pide otro trozo (sin
//     tcache), copia y libera el viejo;
//   · un trozo libre en la tcache guarda en sus primeros 8 bytes el siguiente libre, cifrado con
//     Safe-Linking ((dirección >> 12) ^ siguiente), y en los 8 siguientes una clave al azar
//     (tcache_key): esos 8 bytes quedan «sin valor». Al sacarlo, glibc pone la clave a cero.
//   · un trozo grande (más de 0x410) que se libera pegado al top se junta con él; si no, va a la
//     «unsorted bin» (el búfer de un FILE al cerrarlo, por ejemplo), y se junta con sus vecinos libres.
// Lo que no imita (sacar de los bins grandes, mmap, varios hilos) lanza el error que le pasan.

export const INICIO = 0x555555559000;
const PRIMERO = INICIO + 0x290;           // el primer trozo, después de la tcache_perthread_struct
const MAX_TCACHE = 0x410;                 // el trozo más grande que guarda la tcache (1032 bytes de petición)
const MAX_FAST = 0x80;                    // global_max_fast
const POR_BIN = 7;                        // mp_.tcache_count
const MMAP = 128 * 1024;                  // mp_.mmap_threshold
export const TAM_REGION = 4 * 1024 * 1024;
const PRIMER_BRK = 0x21000;               // el primer sbrk de malloc: 132 KiB (lo que mide el top al empezar)
const TOP_PAD = 0x20000;                  // mp_.top_pad: lo que pide de más cada vez que crece

const tamTrozo = n => Math.max(32, (n + 8 + 15) & ~15);
const cifra = (pos, sig) => (BigInt(pos) >> 12n) ^ BigInt(sig);

export class Monton {
  constructor(mem, noSoportado, aborta) {
    this.mem = mem;
    this.region = mem.region(INICIO, TAM_REGION, "montón");
    this.NoSoportado = noSoportado;
    this.aborta = aborta;               // glibc detecta un error: escribe el mensaje y manda SIGABRT
    this.top = PRIMERO;                 // dónde empieza el trozo top
    this.fin = INICIO + PRIMER_BRK;     // el final del montón (brk); el tamaño del top es lo que queda
    this.trozos = new Map();            // dirección del trozo → { tam, uso: "vivo" | "tcache" | "fast" }
    this.tcache = new Map();            // tamaño de trozo → [direcciones de trozo], la primera es la cabeza
    this.fast = new Map();
    this.cabecera(INICIO, 0x290);
    this.cabecera(this.top, this.fin - this.top);
  }

  cabecera(trozo, tam) {   // el campo size, con PREV_INUSE (todo lo de antes de un trozo está «en uso»)
    const b = new Uint8Array(8);
    new DataView(b.buffer).setBigUint64(0, BigInt(tam | 1), true);
    this.mem.escribe(trozo + 8, b);
  }

  palabra(dir, v) {
    const b = new Uint8Array(8);
    new DataView(b.buffer).setBigUint64(0, BigInt.asUintN(64, BigInt(v)), true);
    this.mem.escribe(dir, b);
  }

  // ── lo de fuera ──
  malloc(n) {
    const tam = this.compruebaTam(n);
    const bin = this.tcache.get(tam);
    if (bin && bin.length) return this.deTcache(tam);
    return this.intMalloc(tam);
  }

  calloc(n, m) {
    const total = BigInt(n) * BigInt(m);
    if (total > BigInt(MMAP)) throw new this.NoSoportado("calloc de un bloque tan grande (glibc lo pide con mmap)");
    const tam = this.compruebaTam(Number(total));
    const p = this.intMalloc(tam);
    this.mem.escribe(p, new Uint8Array(tam - 16 + 8));   // calloc pone a cero lo que se puede usar
    return p;
  }

  free(p) {
    if (p === 0) return;
    const trozo = p - 16;
    const t = this.trozos.get(trozo);
    if (!t) throw new this.NoSoportado("free de una dirección que no devolvió malloc");
    if (t.uso === "tcache") this.aborta("free(): double free detected in tcache 2");
    if (t.uso === "fast" && this.fast.get(t.tam)?.[0] === trozo) this.aborta("double free or corruption (fasttop)");
    if (t.uso === "unsorted") this.aborta("double free or corruption (!prev)");
    if (t.uso !== "vivo") throw new this.NoSoportado("liberar dos veces un bloque que no está en la tcache");
    this.intFree(trozo);
  }

  realloc(p, n) {
    if (p === 0) return this.malloc(n);
    if (n === 0) { this.free(p); return 0; }
    const trozo = p - 16, t = this.trozos.get(trozo);
    if (!t || t.uso !== "vivo") throw new this.NoSoportado("realloc de una dirección que no está viva en el montón");
    const tam = this.compruebaTam(n);
    if (t.tam >= tam) {                         // encoge en el sitio; lo que sobra, si da para un trozo, se libera
      const resto = t.tam - tam;
      if (resto >= 32) {
        t.tam = tam; this.cabecera(trozo, tam);
        const r = trozo + tam;
        this.trozos.set(r, { tam: resto, uso: "vivo" }); this.cabecera(r, resto);
        this.intFree(r);
      }
      return p;
    }
    if (this.trozos.get(trozo + t.tam)?.uso === "unsorted") throw new this.NoSoportado("realloc con un trozo libre grande detrás");
    if (trozo + t.tam === this.top) {           // detrás está el top: crece en el sitio
      this.compruebaTop(trozo + tam);
      this.top = trozo + tam;
      t.tam = tam; this.cabecera(trozo, tam);
      this.cabecera(this.top, this.fin - this.top);
      return p;
    }
    const nuevo = this.intMalloc(tam);          // otro trozo (sin la tcache), copia y libera el viejo
    const usable = t.tam - 8;
    this.mem.copia(nuevo, this.mem.lee(p, usable), this.mem.leeDef(p, usable));
    this.intFree(trozo);
    return nuevo;
  }

  // ── por dentro ──
  compruebaTam(n) {
    if (n >= MMAP) throw new this.NoSoportado("un bloque tan grande (glibc lo pide con mmap)");
    return tamTrozo(n);
  }

  compruebaTop(fin) {
    if (fin > INICIO + TAM_REGION - TOP_PAD - 0x1000) throw new this.NoSoportado("un montón de más de " + (TAM_REGION >> 20) + " MiB");
    // si el top no llega, malloc pide más al sistema (sysmalloc: lo que falta, más top_pad, en páginas)
    if (fin + 32 > this.fin) this.fin += Math.ceil((fin - this.top + TOP_PAD + 32 - (this.fin - this.top)) / 0x1000) * 0x1000;
  }

  deTcache(tam) {   // tcache_get
    const bin = this.tcache.get(tam);
    const trozo = bin.shift();
    this.trozos.get(trozo).uso = "vivo";
    this.palabra(trozo + 24, 0);                // e->key = 0
    return trozo + 16;
  }

  intMalloc(tam) {   // _int_malloc
    if (tam <= MAX_FAST) {
      const fb = this.fast.get(tam);
      if (fb && fb.length) {
        const trozo = fb.shift();
        this.trozos.get(trozo).uso = "vivo";
        // los demás de esa fastbin pasan a la tcache, mientras quepan
        const bin = this.tcache.get(tam) || [];
        while (fb.length && bin.length < POR_BIN) {
          const otro = fb.shift();
          this.trozos.get(otro).uso = "tcache";
          this.ponTcache(otro, tam, bin);
        }
        this.tcache.set(tam, bin);
        return trozo + 16;
      }
    }
    if (tam > MAX_TCACHE && [...this.fast.values()].some(f => f.length))
      throw new this.NoSoportado("un bloque grande con trozos en las fastbins (glibc los junta antes)");
    if ([...this.trozos.values()].some(t => t.uso === "unsorted"))
      throw new this.NoSoportado("pedir memoria con trozos grandes libres en medio del montón (glibc los reparte antes)");
    const trozo = this.top;
    this.compruebaTop(trozo + tam);
    this.top = trozo + tam;
    this.cabecera(trozo, tam);
    this.cabecera(this.top, this.fin - this.top);
    this.trozos.set(trozo, { tam, uso: "vivo" });
    return trozo + 16;
  }

  ponTcache(trozo, tam, bin) {   // tcache_put: el nuevo va delante y apunta al que era la cabeza
    const sig = bin.length ? bin[0] + 16 : 0;
    this.palabra(trozo + 16, cifra(trozo + 16, sig));
    this.mem.olvida(trozo + 24, 8);              // la clave tcache_key es al azar
    bin.unshift(trozo);
  }

  intFree(trozo) {   // _int_free
    const t = this.trozos.get(trozo);
    const tam = t.tam;
    if (tam <= MAX_TCACHE) {
      const bin = this.tcache.get(tam) || [];
      if (bin.length < POR_BIN) { t.uso = "tcache"; this.ponTcache(trozo, tam, bin); this.tcache.set(tam, bin); return; }
    }
    if (tam <= MAX_FAST) {   // a su fastbin, delante, apuntando a la cabeza (cifrado igual)
      const fb = this.fast.get(tam) || [];
      const sig = fb.length ? fb[0] + 16 : 0;
      this.palabra(trozo + 16, cifra(trozo + 16, sig));
      fb.unshift(trozo);
      this.fast.set(tam, fb);
      t.uso = "fast";
      return;
    }
    // un trozo grande: se junta con el libre de antes y con el de después (o con el top)
    let ini = trozo, fin = trozo + tam;
    this.trozos.delete(trozo);
    const antes = [...this.trozos.entries()].find(([d, x]) => d + x.tam === ini && x.uso === "unsorted");
    if (antes) { ini = antes[0]; this.trozos.delete(antes[0]); }
    const despues = this.trozos.get(fin);
    if (despues && despues.uso === "unsorted") { this.trozos.delete(fin); fin += despues.tam; }
    if (fin === this.top) {   // pegado al top: se junta con él
      this.top = ini;
      this.cabecera(this.top, this.fin - this.top);
      return;
    }
    this.trozos.set(ini, { tam: fin - ini, uso: "unsorted" });
    this.cabecera(ini, fin - ini);
  }
}
