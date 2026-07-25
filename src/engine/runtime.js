// Machine: memory, standard library and the object the generated code calls `$`.
import { T, typeName, isStruct } from "./types.js";
import { Screen } from "./bgi.js";

export class Fault extends Error {
  constructor(message, line, hint) { super(message); this.name = "Fault"; this.line = line; this.hint = hint; }
}
class Exit { constructor(code) { this.code = code; } }

const SIZE = 16 * 1024 * 1024;
const STACK = 4 * 1024 * 1024;
const dec = new TextDecoder("utf-8");

export class Machine {
  constructor(unit, { out, raster, seed } = {}) {
    this.unit = unit;
    this.write = out || (() => {});
    this.raster = raster;
    const buf = (this.buf = new ArrayBuffer(SIZE));
    this.heap = {
      H8: new Int8Array(buf), U8: new Uint8Array(buf), H16: new Int16Array(buf), U16: new Uint16Array(buf), H32: new Int32Array(buf), U32: new Uint32Array(buf),
      H64: new BigInt64Array(buf), U64: new BigUint64Array(buf), F32: new Float32Array(buf), F64: new Float64Array(buf), LIMIT: SIZE - STACK,
    };
    this.sp = SIZE - 64;
    this.brk = Math.max(65536, Math.ceil(unit.dataEnd / 4096) * 4096);
    this.blocks = new Map(); // live malloc blocks
    this.freed = new Map(); // size -> [addr]
    this.n = 0;
    this.fuel = 20000;
    this.fs = [];
    this.ft = [];
    this.input = "";
    this.eof = false;
    this.keys = [];
    this.notes = [];
    this.rng = seed ?? 1;
    this.t0 = Date.now();
    this.screen = null;
    this.peak = this.sp;
    for (const s of unit.strings) this.heap.U8.set(s.bytes, s.addr);
    this.ops = this.makeOps();
    this.prog = new Function("$", unit.js)(this);
  }
  *main() {
    yield* this.prog.init();
    try { return (yield* this.prog.main(0, 0)) | 0; } catch (e) { if (e instanceof Exit) return e.code; throw e; }
  }

  fault(msg, hint) { throw new Fault(msg, this.n, hint); }
  overflow(name) { this.fault("Stack overflow", `'${name}' called itself too many times. Check the condition that should stop the recursion.`); }
  note(msg, hint) { if (!this.notes.some((n) => n.message === msg && n.line === this.n) && this.notes.length < 30) this.notes.push({ message: msg, line: this.n, hint, run: true }); }

  makeOps() {
    const $ = this, h = this.heap;
    const bad = (a) => $.fault(a < 4096 ? "Null pointer assignment" : "Segmentation fault", a < 4096 ? "The program used a pointer that points nowhere. Give it an address with & or malloc first." : "The program used an address that doesn't belong to it. Check array indexes and pointers.");
    const ck = (a, n) => { if (!(a >= 4096 && a + n <= SIZE)) bad(a); return a; };
    const o = {};
    const add = (k, view, sh) => {
      const n = 1 << sh, V = h[view];
      o["l_" + k] = sh === 0 ? (a) => V[ck(a, 1)] : (a) => (a & (n - 1) ? slow(k, a) : V[ck(a, n) >>> sh]);
      o["s_" + k] = sh === 0 ? (a, v) => (V[ck(a, 1)] = v) : (a, v) => (a & (n - 1) ? slow(k, a, v) : (V[ck(a, n) >>> sh] = v));
    };
    const dv = new DataView(this.buf);
    const DV = { i16: "Int16", u16: "Uint16", i32: "Int32", u32: "Uint32", ptr: "Uint32", i64: "BigInt64", u64: "BigUint64", f32: "Float32", f64: "Float64" };
    const slow = (k, a, v) => { ck(a, 8); if (v === undefined) return dv["get" + DV[k]](a, true); dv["set" + DV[k]](a, v, true); return v; };
    add("i8", "H8", 0); add("u8", "U8", 0); add("i16", "H16", 1); add("u16", "U16", 1); add("i32", "H32", 2); add("u32", "U32", 2); add("ptr", "U32", 2);
    add("i64", "H64", 3); add("u64", "U64", 3); add("f32", "F32", 2); add("f64", "F64", 3);
    o.nz = (v) => { if (v === 0 || v === 0n) $.fault("Divide error", "The program divided a whole number by zero."); return v; };
    o.bx = (i, n, name) => { if (i < 0 || i >= n) { if (i !== n) $.note(`${name}[${i}] is outside the array`, `'${name}' has ${n} ${n === 1 ? "element" : "elements"}, numbered 0 to ${n - 1}.`); else $.edge(name, n); } return i; };
    o.f2i = (v) => (v !== v || Math.abs(v) >= 2147483648 ? -2147483648 : Math.trunc(v));
    o.f2b = (v, u) => (Number.isFinite(v) ? (u ? BigInt.asUintN(64, BigInt(Math.trunc(v))) : BigInt.asIntN(64, BigInt(Math.trunc(v)))) : 0n);
    o.mcpy = (d, s, n) => { if (d !== s) { ck(d, n); ck(s, n); h.U8.copyWithin(d, s, s + n); } return d; };
    o.zero = (d, n) => h.U8.fill(0, d, d + n);
    o.valloc = (n, size) => {
      if (n <= 0) $.fault("Array size is zero or negative", `The array was asked to hold ${n} elements.`);
      $.sp = ($.sp - n * size) & ~15;
      if ($.sp < h.LIMIT) $.fault("Stack overflow", `An array of ${n} elements is too large for the stack. Use malloc.`);
      return $.sp;
    };
    return o;
  }
  edge(name, n) { this.note(`${name}[${n}] is one past the end`, `'${name}' has ${n} ${n === 1 ? "element" : "elements"}, numbered 0 to ${n - 1}. A loop may need < instead of <=.`); }

  // ---- text helpers
  cstr(a) { const { U8 } = this.heap; if (a < 4096) { this.fault("Null pointer assignment", "Text was expected here but the pointer is empty."); } let e = a; while (e < SIZE && U8[e]) e++; return U8.subarray(a, e); }
  js(a) { return dec.decode(this.cstr(a)); }
  put(a, bytes) { this.heap.U8.set(bytes, a); this.heap.U8[a + bytes.length] = 0; return a; }

  fmt(f, args, tags) {
    const F = this.cstr(f), out = [];
    let k = 0;
    const push = (s) => { for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i) & 255); };
    for (let i = 0; i < F.length; i++) {
      if (F[i] !== 37) { out.push(F[i]); continue; }
      let j = i + 1, fl = "", w = "", p = null, len = "";
      const ch = () => String.fromCharCode(F[j]);
      while ("-+ #0".includes(ch()) && j < F.length) fl += String.fromCharCode(F[j++]);
      if (ch() === "*") { w = Number(args[k++]); if (w < 0) { fl += "-"; w = -w; } j++; } else while (F[j] >= 48 && F[j] <= 57) w += String.fromCharCode(F[j++]);
      if (ch() === ".") { j++; p = 0; if (ch() === "*") { p = Number(args[k++]); j++; } else while (F[j] >= 48 && F[j] <= 57) p = p * 10 + F[j++] - 48; }
      while ("hlLzjtI".includes(ch()) && j < F.length) { len += String.fromCharCode(F[j++]); if (len === "I") { if (F[j] === 54) j += 2; len = "ll"; } }
      if (j >= F.length) { out.push(37); continue; }
      const c = ch();
      i = j;
      if (c === "%") { out.push(37); continue; }
      const tag = tags[k];
      let v = args[k++], s = "", num = false;
      if (v === undefined && c !== "%") v = 0;
      const pad = (str, bytes) => {
        const n = (bytes || str).length, g = Math.max(0, w - n);
        const L = fl.includes("-");
        if (!L) { if (num && fl.includes("0") && (p == null || "fFeEgG".includes(c))) { const m = /^([+\- ]|0x)?/i.exec(str)[0]; push(m + "0".repeat(g) + str.slice(m.length)); return; } push(" ".repeat(g)); }
        if (bytes) for (const b of bytes) out.push(b); else push(str);
        if (L) push(" ".repeat(g));
      };
      const sign = (neg, body) => (neg ? "-" : fl.includes("+") ? "+" : fl.includes(" ") ? " " : "") + body;
      switch (c) {
        case "d": case "i": {
          num = true;
          if (tag === "f") { // reading a double as an int shows its raw low bits
            this.heap.F64[2] = v; v = this.heap.H32[4]; this.heap.F64[2] = 0;
          }
          let b = typeof v === "bigint" ? v : BigInt(Math.trunc(Number(v)) || 0);
          b = len.startsWith("ll") ? BigInt.asIntN(64, b) : len === "h" ? BigInt.asIntN(16, b) : len === "hh" ? BigInt.asIntN(8, b) : BigInt.asIntN(32, b);
          let d = (b < 0n ? -b : b).toString();
          if (p != null) d = p === 0 && b === 0n ? "" : d.padStart(p, "0");
          pad(sign(b < 0n, d)); break;
        }
        case "u": case "x": case "X": case "o": {
          num = true;
          if (tag === "f") v = 0;
          const b = BigInt.asUintN(len.startsWith("ll") ? 64 : len === "h" ? 16 : len === "hh" ? 8 : 32, typeof v === "bigint" ? v : BigInt(Math.trunc(Number(v)) || 0));
          let d = b.toString(c === "u" ? 10 : c === "o" ? 8 : 16);
          if (p != null) d = d.padStart(p, "0");
          if (fl.includes("#") && b) d = c === "o" ? "0" + d : "0x" + d;
          pad(c === "X" ? d.toUpperCase() : d); break;
        }
        case "c": pad("", [Number(v) & 255]); break;
        case "s": {
          if (tag !== "s" && tag !== "p" && Number(v) < 4096) this.fault("Segmentation fault", "%s was given a number, not text. Use %d or %c.");
          const b = v === 0 ? [..."(null)"].map((x) => x.charCodeAt(0)) : this.cstr(Number(v));
          pad("", p == null ? b : b.slice(0, p)); break;
        }
        case "f": case "F": case "e": case "E": case "g": case "G": {
          num = true;
          const x = tag === "f" ? Number(v) : 0;
          let d;
          const ax = Math.abs(x), neg = x < 0 || Object.is(x, -0);
          if (!Number.isFinite(x)) d = x !== x ? "nan" : "inf";
          else if (c === "f" || c === "F") d = fixed(ax, p ?? 6);
          else if (c === "e" || c === "E") d = expo(ax, p ?? 6);
          else {
            const P = p === 0 ? 1 : (p ?? 6);
            const X = ax === 0 ? 0 : +ax.toExponential(P - 1).split("e")[1];
            d = X < -4 || X >= P ? expo(ax, P - 1) : fixed(ax, P - 1 - X);
            if (!fl.includes("#") && d.includes(".")) d = d.replace(/\.?0+(?=e|$)/, "");
          }
          if (c === "E" || c === "G") d = d.toUpperCase();
          pad(sign(neg, d)); break;
        }
        case "p": pad(Number(v).toString(16).toUpperCase().padStart(16, "0")); break;
        case "n": break;
        default: push("%" + c);
      }
    }
    return Uint8Array.from(out);
  }
  emit(bytes) { this.write(dec.decode(bytes, { stream: false }), this.attr); return bytes.length; }
  printf(f, a, t) { return this.emit(this.fmt(f, a, t)); }
  cprintf(f, a, t) { return this.printf(f, a, t); }
  fprintf(s, f, a, t) { return this.printf(f, a, t); }
  sprintf(d, f, a, t) { const b = this.fmt(f, a, t); this.put(d, b); return b.length; }
  snprintf(d, n, f, a, t) { const b = this.fmt(f, a, t); if (n) this.put(d, b.slice(0, n - 1)); return b.length; }
  puts(a) { this.emit(this.cstr(a)); this.write("\n", this.attr); return 0; }
  cputs(a) { return this.emit(this.cstr(a)); }
  fputs(a) { return this.emit(this.cstr(a)); }
  putchar(c) { this.utf ||= []; c &= 255; // gather multi-byte characters printed one byte at a time
    if (c < 128 && !this.utf.length) this.write(String.fromCharCode(c), this.attr);
    else { this.utf.push(c); const need = this.utf[0] >= 240 ? 4 : this.utf[0] >= 224 ? 3 : 2; if (this.utf.length >= need || c < 128) { this.write(dec.decode(Uint8Array.from(this.utf)), this.attr); this.utf = []; } }
    return c; }
  putc(c) { return this.putchar(c); }
  fputc(c) { return this.putchar(c); }
  perror(a) { this.emit(this.cstr(a)); this.write(": Error 0\n"); }
  fflush() { return 0; }

  // ---- input. Characters are bytes so C sees what a real terminal would send.
  feed(text) { this.input += text; }
  *peekc() { while (!this.input.length) { if (this.eof) return -1; yield { w: "in" }; } return this.input.charCodeAt(0) & 255; }
  *getchar() { const c = yield* this.peekc(); if (c >= 0) this.input = this.input.slice(1); return c; }
  *getc() { return yield* this.getchar(); }
  *fgetc() { return yield* this.getchar(); }
  *readline(max) {
    let s = "";
    for (;;) {
      if (s.length >= max) return s;
      const c = yield* this.getchar();
      if (c < 0) return s.length ? s : null;
      s += String.fromCharCode(c);
      if (c === 10) return s;
    }
  }
  *gets(a) { const s = yield* this.readline(1e6); if (s == null) return 0; return this.put(a, bin(s.replace(/\n$/, ""))); }
  *fgets(a, n) { const s = yield* this.readline(n - 1); if (s == null) return 0; return this.put(a, bin(s)); }
  *scanf(f, ptrs, tags) { return yield* this.scan(f, ptrs, tags, { peek: () => this.peekc(), next: () => { this.input = this.input.slice(1); } }); }
  *fscanf(s, f, p, t) { return yield* this.scanf(f, p, t); }
  *sscanf(src, f, ptrs, tags) {
    const b = this.cstr(src); let i = 0;
    return yield* this.scan(f, ptrs, tags, { *peek() { return i < b.length ? b[i] : -1; }, next() { i++; } });
  }
  *scan(f, ptrs, tags, io) {
    const F = String.fromCharCode(...this.cstr(f));
    const { heap: h } = this;
    let k = 0, done = 0;
    const space = (c) => c === 32 || (c >= 9 && c <= 13);
    const skip = function* () { let c; while (space((c = yield* io.peek()))) io.next(); return c; };
    for (let i = 0; i < F.length; i++) {
      const c = F.charCodeAt(i);
      if (space(c)) { if (i === F.length - 1 && !this.eof) { while (this.input.length && space(this.input.charCodeAt(0))) this.input = this.input.slice(1); if (!this.warnedWs) { this.warnedWs = true; this.note("scanf format ends with a space", "It keeps waiting until something other than a space is typed. Remove it."); } yield* skip(); } else yield* skip(); continue; }
      if (c !== 37) { const x = yield* io.peek(); if (x !== c) return done || (x < 0 ? -1 : 0); io.next(); continue; }
      const m = /^%(\*)?(\d+)?(hh|h|ll|l|L|z|I64)?(\[\^?\]?[^\]]*\]|.)/.exec(F.slice(i));
      if (!m) return done;
      i += m[0].length - 1;
      const [, star, w, len = "", conv] = m, max = w ? +w : Infinity;
      if (conv === "%") { if ((yield* skip()) !== 37) return done; io.next(); continue; }
      let p = 0;
      if (!star) { p = Number(ptrs[k]); k++; if (!(p >= 4096)) this.fault("Null pointer assignment", "scanf needs the variable's address. Write & before its name."); }
      if (conv === "c") {
        for (let q = 0; q < (w ? +w : 1); q++) { const x = yield* io.peek(); if (x < 0) return done || -1; io.next(); if (!star) h.U8[p + q] = x; }
        if (!star) done++;
        continue;
      }
      if (conv[0] === "[" || conv === "s") {
        let test;
        if (conv === "s") { const x = yield* skip(); if (x < 0) return done || -1; test = (x2) => x2 >= 0 && !space(x2); }
        else { const neg = conv[1] === "^"; const set = new Set(); const body = conv.slice(neg ? 2 : 1, -1); for (let q = 0; q < body.length; q++) { if (body[q + 1] === "-" && q + 2 < body.length) { for (let z = body.charCodeAt(q); z <= body.charCodeAt(q + 2); z++) set.add(z); q += 2; } else set.add(body.charCodeAt(q)); } if ((yield* io.peek()) < 0) return done || -1; test = (x2) => x2 >= 0 && set.has(x2) !== neg; }
        let n = 0;
        while (n < max) { const x = yield* io.peek(); if (!test(x)) break; io.next(); if (!star) h.U8[p + n] = x; n++; }
        if (!n) return done;
        if (!star) { h.U8[p + n] = 0; done++; }
        continue;
      }
      let x = yield* skip(), s = "";
      if (x < 0) return done || -1;
      const isF = "fFeEgG".includes(conv), hex = "xX".includes(conv) || conv === "p";
      const ok = (t) => (isF ? /^[+-]?(\d*\.?\d*([eE][+-]?\d*)?)$/ : hex ? /^[+-]?(0[xX]?)?[0-9a-fA-F]*$/ : /^[+-]?\d*$/).test(t);
      while (s.length < max && x >= 0 && !space(x) && ok(s + String.fromCharCode(x))) { s += String.fromCharCode(x); io.next(); x = yield* io.peek(); }
      if (!/[0-9a-fA-F]/.test(s)) return done;
      if (star) continue;
      if (isF) { const v = parseFloat(s); if (len === "l" || len === "L") h.F64[p >> 3] = v; else h.F32[p >> 2] = v; }
      else {
        const neg = s[0] === "-", body = s.replace(/^[+-]/, "");
        let v = hex ? BigInt("0x" + (body.replace(/^0x/i, "") || "0")) : conv === "o" ? BigInt("0o" + body) : BigInt(body);
        if (neg) v = -v;
        if (len === "ll" || len === "I64") h.H64[p >> 3] = BigInt.asIntN(64, v);
        else if (len === "h") h.H16[p >> 1] = Number(BigInt.asIntN(16, v));
        else if (len === "hh") h.H8[p] = Number(BigInt.asIntN(8, v));
        else new DataView(this.buf).setInt32(p, Number(BigInt.asIntN(32, v)), true);
      }
      done++;
    }
    return done;
  }

  // ---- stdlib
  malloc(n) {
    if (n === 0) n = 1;
    if (n > SIZE) return 0;
    const sz = (n + 31) & ~15;
    const pool = this.freed.get(sz);
    let a;
    if (pool?.length) a = pool.pop();
    else { a = this.brk; if (a + sz > SIZE - STACK) return 0; this.brk += sz; }
    this.blocks.set(a, { size: n, sz, line: this.n });
    return a;
  }
  calloc(n, s) { const a = this.malloc(n * s); if (a) this.heap.U8.fill(0, a, a + n * s); return a; }
  realloc(p, n) { if (!p) return this.malloc(n); const b = this.blocks.get(p); if (!b) this.fault("Heap is corrupted", "realloc was given an address that malloc never returned."); const a = this.malloc(n); if (a) { this.heap.U8.copyWithin(a, p, p + Math.min(n, b.size)); this.free(p); } return a; }
  free(p) { if (!p) return; const b = this.blocks.get(p); if (!b) this.fault("Heap is corrupted", "free was given an address that malloc never returned, or one already freed."); this.blocks.delete(p); if (!this.freed.has(b.sz)) this.freed.set(b.sz, []); this.freed.get(b.sz).push(p); }
  abs(x) { return Math.abs(x) | 0; }
  labs(x) { return Math.abs(x) | 0; }
  llabs(x) { return x < 0n ? -x : x; }
  atoi(a) { return parseInt(this.js(a), 10) | 0; }
  atol(a) { return this.atoi(a); }
  atof(a) { return parseFloat(this.js(a)) || 0; }
  strtol(a, e, base) { const s = this.js(a), m = (base === 16 ? /^\s*[+-]?(0x)?[0-9a-f]+/i : base === 2 ? /^\s*[+-]?[01]+/ : /^\s*[+-]?\d+/).exec(s); if (e) this.heap.U32[e >> 2] = a + (m ? m[0].length : 0); return m ? parseInt(m[0], base || 10) | 0 : 0; }
  strtod(a, e) { const m = /^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(this.js(a)); if (e) this.heap.U32[e >> 2] = a + (m ? m[0].length : 0); return m ? parseFloat(m[0]) : 0; }
  rand() { this.rng = (Math.imul(this.rng, 214013) + 2531011) | 0; return (this.rng >> 16) & 0x7fff; }
  srand(s) { this.rng = s | 0; }
  random(n) { return n > 0 ? this.rand() % n : 0; }
  randomize() { this.rng = Date.now() | 0; }
  exit(c) { throw new Exit(c); }
  abort() { this.fault("Abnormal program termination"); }
  assert(x) { if (!x) this.fault("Assertion failed", "The condition inside assert() was false."); }
  system(a) { const c = this.js(a).trim().toLowerCase(); if (c === "cls" || c === "clear") this.write("\f"); return 0; }
  itoa(v, a, base) { return this.put(a, bin((base === 10 ? v : v >>> 0).toString(base))); }
  *qsort(base, n, size, cmp) {
    const f = this.ft[cmp - 16]; if (!f) this.fault("Call through a bad function pointer");
    const { U8 } = this.heap;
    const A = this.malloc(size * n || 1), B = this.malloc(size * n || 1);
    U8.copyWithin(A, base, base + n * size);
    let src = A, dst = B;
    for (let w = 1; w < n; w *= 2) {
      for (let lo = 0; lo < n; lo += 2 * w) {
        let i = lo, j = Math.min(lo + w, n), k = lo; const m = j, hi = Math.min(lo + 2 * w, n);
        while (k < hi) { const left = i < m && (j >= hi || ((yield* f(src + i * size, src + j * size)) | 0) <= 0); const from = src + (left ? i++ : j++) * size; U8.copyWithin(dst + k++ * size, from, from + size); }
      }
      [src, dst] = [dst, src];
    }
    U8.copyWithin(base, src, src + n * size);
    this.free(A); this.free(B);
  }
  *bsearch(key, base, n, size, cmp) { const f = this.ft[cmp - 16]; let lo = 0, hi = n - 1; while (lo <= hi) { const m = (lo + hi) >> 1, c = (yield* f(key, base + m * size)) | 0; if (!c) return base + m * size; if (c < 0) hi = m - 1; else lo = m + 1; } return 0; }

  // ---- string.h
  strlen(a) { return this.cstr(a).length; }
  strcpy(d, s) { return this.put(d, this.cstr(s).slice()); }
  strncpy(d, s, n) { const b = this.cstr(s), { U8 } = this.heap; for (let i = 0; i < n; i++) U8[d + i] = b[i] || 0; return d; }
  strcat(d, s) { const b = this.cstr(s).slice(); this.put(d + this.strlen(d), b); return d; }
  strncat(d, s, n) { const b = this.cstr(s).slice(0, n); this.put(d + this.strlen(d), b); return d; }
  strncmp(a, b, n) { const { U8 } = this.heap; this.cstr(a); this.cstr(b); for (let i = 0; i < n; i++) { const x = U8[a + i], y = U8[b + i]; if (x !== y) return x < y ? -1 : 1; if (!x) break; } return 0; }
  strcmp(a, b) { return this.strncmp(a, b, SIZE); }
  stricmp(a, b) { const x = this.js(a).toLowerCase(), y = this.js(b).toLowerCase(); return x < y ? -1 : +(x > y); }
  strcasecmp(a, b) { return this.stricmp(a, b); }
  strchr(a, c) { const b = this.cstr(a); c &= 255; if (!c) return a + b.length; const i = b.indexOf(c); return i < 0 ? 0 : a + i; }
  strrchr(a, c) { const b = this.cstr(a); c &= 255; if (!c) return a + b.length; const i = b.lastIndexOf(c); return i < 0 ? 0 : a + i; }
  strstr(a, b) { const i = raw(this.cstr(a)).indexOf(raw(this.cstr(b))); return i < 0 ? 0 : a + i; }
  strspn(a, b) { const s = this.cstr(a), t = this.cstr(b); let i = 0; while (i < s.length && t.includes(s[i])) i++; return i; }
  strcspn(a, b) { const s = this.cstr(a), t = this.cstr(b); let i = 0; while (i < s.length && !t.includes(s[i])) i++; return i; }
  strpbrk(a, b) { const i = this.strcspn(a, b); return this.heap.U8[a + i] ? a + i : 0; }
  strtok(a, d) { const { U8 } = this.heap; let p = a || this.tok; if (!p) return 0; p += this.strspn(p, d); if (!U8[p]) { this.tok = 0; return 0; } const e = p + this.strcspn(p, d); if (U8[e]) { U8[e] = 0; this.tok = e + 1; } else this.tok = 0; return p; }
  strdup(a) { const b = this.cstr(a).slice(); return this.put(this.malloc(b.length + 1), b); }
  strrev(a) { this.cstr(a).reverse(); return a; }
  strupr(a) { const b = this.cstr(a); for (let i = 0; i < b.length; i++) b[i] = this.toupper(b[i]); return a; }
  strlwr(a) { const b = this.cstr(a); for (let i = 0; i < b.length; i++) b[i] = this.tolower(b[i]); return a; }
  memset(a, c, n) { if (n) { this.ops.l_u8(a); this.ops.l_u8(a + n - 1); } this.heap.U8.fill(c & 255, a, a + n); return a; }
  memcpy(d, s, n) { return this.ops.mcpy(d, s, n); }
  memmove(d, s, n) { return this.ops.mcpy(d, s, n); }
  memcmp(a, b, n) { const { U8 } = this.heap; for (let i = 0; i < n; i++) if (U8[a + i] !== U8[b + i]) return U8[a + i] < U8[b + i] ? -1 : 1; return 0; }

  // ---- ctype.h
  isalpha(c) { return +((c | 32) >= 97 && (c | 32) <= 122 && c < 128 && c > 0); }
  isdigit(c) { return +(c >= 48 && c <= 57); }
  isalnum(c) { return this.isalpha(c) | this.isdigit(c); }
  isspace(c) { return +(c === 32 || (c >= 9 && c <= 13)); }
  isupper(c) { return +(c >= 65 && c <= 90); }
  islower(c) { return +(c >= 97 && c <= 122); }
  isprint(c) { return +(c >= 32 && c < 127); }
  iscntrl(c) { return +((c >= 0 && c < 32) || c === 127); }
  ispunct(c) { return +(c > 32 && c < 127 && !this.isalnum(c)); }
  isxdigit(c) { return this.isdigit(c) | +((c | 32) >= 97 && (c | 32) <= 102); }
  toupper(c) { return this.islower(c) ? c - 32 : c; }
  tolower(c) { return this.isupper(c) ? c + 32 : c; }

  time(p) { const t = (Date.now() / 1000) | 0; if (p) this.heap.H32[p >> 2] = t; return t; }
  clock() { return Date.now() - this.t0; }
  difftime(a, b) { return a - b; }

  // ---- conio.h and dos.h
  clrscr() { this.write("\f"); }
  textcolor(c) { this.attr = { ...this.attr, fg: c & 15 }; }
  textbackground(c) { this.attr = { ...this.attr, bg: c & 7 }; }
  gotoxy() {}
  kbhit() { return +(this.keys.length > 0); }
  *getch() { while (!this.keys.length) { if (this.eof) return -1; yield { w: "key" }; } return this.keys.shift(); }
  *getche() { const c = yield* this.getch(); if (c > 0) this.write(String.fromCharCode(c)); return c; }
  *delay(ms) { yield { w: "ms", ms }; }
  *sleep(s) { yield { w: "ms", ms: s * 1000 }; }
  *Sleep(ms) { yield { w: "ms", ms }; }
  sound(f) { this.onsound?.(f); }
  nosound() { this.onsound?.(0); }

  // ---- graphics.h
  get g() { if (!this.screen) this.fault("BGI Error: Graphics not initialized (use 'initgraph')", "Call initgraph or initwindow before drawing."); return this.screen; }
  initgraph(d, m) { this.heap.H32[d >> 2] = 9; this.heap.H32[m >> 2] = 2; this.openScreen(640, 480); }
  detectgraph(d, m) { this.heap.H32[d >> 2] = 9; this.heap.H32[m >> 2] = 2; }
  initwindow(w, h) { this.openScreen(w, h); return 0; }
  openScreen(w, h) { this.screen = new Screen(w, h); this.onscreen?.(this.screen); }
  closegraph() { if (this.screen) { this.closed = true; this.onscreen?.(null); } }
  graphresult() { return 0; }
  grapherrormsg() { const a = this.malloc(12); return this.put(a, bin("No error")); }
  cleardevice() { this.g.clear(); }
  line(a, b, c, d) { this.g.line(a, b, c, d); }
  lineto(x, y) { const g = this.g; g.line(g.x, g.y, x, y); g.x = x; g.y = y; }
  linerel(x, y) { this.lineto(this.g.x + x, this.g.y + y); }
  moveto(x, y) { this.g.x = x; this.g.y = y; }
  moverel(x, y) { this.g.x += x; this.g.y += y; }
  rectangle(a, b, c, d) { this.g.rect(a, b, c, d); }
  circle(x, y, r) { this.g.arc(x, y, 0, 360, r, r); }
  arc(x, y, a, b, r) { this.g.arc(x, y, a, b, r, r); }
  ellipse(x, y, a, b, rx, ry) { this.g.arc(x, y, a, b, rx, ry); }
  fillellipse(x, y, rx, ry) { this.g.fillEllipse(x, y, Math.abs(rx), Math.abs(ry)); }
  pieslice(x, y, a, b, r) { this.g.pie(x, y, a, b, r, r); }
  sector(x, y, a, b, rx, ry) { this.g.pie(x, y, a, b, rx, ry); }
  bar(a, b, c, d) { this.g.bar(a, b, c, d); }
  bar3d(l, t, r, b, d, top) { const g = this.g, k = (d * 3) >> 2; g.bar(l, t, r, b); g.rect(l, t, r, b); if (d) { if (top) { g.line(l, t, l + d, t - k); g.line(l + d, t - k, r + d, t - k); g.line(r, t, r + d, t - k); } g.line(r + d, t - k, r + d, b - k); g.line(r + d, b - k, r, b); } }
  putpixel(x, y, c) { this.g.put(x, y, c & 15); }
  getpixel(x, y) { return this.g.get(x, y); }
  floodfill(x, y, c) { this.g.flood(x, y, c & 15); }
  setcolor(c) { this.g.color = c & 15; }
  getcolor() { return this.g.color; }
  setbkcolor(c) { this.g.bk = c & 15; this.g.dirty = true; }
  getbkcolor() { return this.g.bk; }
  setpalette() {}
  getmaxcolor() { return 15; }
  setfillstyle(p, c) { this.g.setFill(p, c); }
  setlinestyle(s, p, t) { this.g.setLine(s, t); }
  settextstyle(f, d, s) { this.g.tdir = d; this.g.tsize = Math.max(1, Math.min(10, s)); }
  settextjustify(h, v) { this.g.hj = h; this.g.vj = v; }
  outtextxy(x, y, a) { this.g.text(x, y, this.js(a), this.raster); }
  outtext(a) { const g = this.g; g.x += g.text(g.x, g.y, this.js(a), this.raster); }
  textwidth(a) { return this.strlen(a) * 8 * this.g.tsize; }
  textheight() { return 16 * this.g.tsize; }
  getmaxx() { return this.g.w - 1; }
  getmaxy() { return this.g.h - 1; }
  getx() { return this.g.x; }
  gety() { return this.g.y; }
  points(n, a) { return Array.from({ length: n * 2 }, (_, i) => this.ops.l_i32(a + i * 4)); }
  drawpoly(n, a) { this.g.poly(this.points(n, a), false); }
  fillpoly(n, a) { this.g.poly(this.points(n, a), true); }
  setactivepage(n) { this.g.px = this.g.page(n); }
  setvisualpage(n) { this.g.page(n); this.g.shown = n & 1; this.g.dirty = true; }
  // Saved pieces of screen use Borland's size: a small header, then four bits a pixel.
  imagesize(a, b, c, d) { return ((Math.abs(c - a) + 8) >> 3) * 4 * (Math.abs(d - b) + 1) + 6; }
  getimage(a, b, c, d, at) {
    const w = Math.abs(c - a) + 1, h = Math.abs(d - b) + 1, x = Math.min(a, c), y = Math.min(b, d), size = this.imagesize(a, b, c, d), U = this.heap.U8, row = ((w + 7) >> 3) * 4;
    this.memset(at, 0, size);
    U[at] = w; U[at + 1] = w >> 8; U[at + 2] = h; U[at + 3] = h >> 8;
    for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) U[at + 6 + j * row + (k >> 1)] |= this.g.get(x + k, y + j) << ((k & 1) * 4);
  }
  putimage(x, y, at, op) {
    this.ops.l_i32(at);
    const U = this.heap.U8, w = U[at] | (U[at + 1] << 8), h = U[at + 2] | (U[at + 3] << 8), row = ((w + 7) >> 3) * 4, g = this.g;
    if (w > 1024 || h > 768 || at + 6 + row * h > U.length) return;
    for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) {
      const c = (U[at + 6 + j * row + (k >> 1)] >> ((k & 1) * 4)) & 15, was = op ? g.get(x + k, y + j) : 0;
      g.put(x + k, y + j, op === 1 ? c ^ was : op === 2 ? c | was : op === 3 ? c & was : op === 4 ? ~c & 15 : c);
    }
  }
  swapbuffers() { const g = this.g; g.dirty = true; }

  // ---- inspection for the watch window
  read(t, a) {
    const h = this.heap;
    if (a + t.size > SIZE || a < 0) return null;
    switch (t.k) {
      case "i8": return h.H8[a]; case "u8": return h.U8[a]; case "i16": return h.H16[a >> 1]; case "u16": return h.U16[a >> 1]; case "i32": return h.H32[a >> 2]; case "u32": case "ptr": return h.U32[a >> 2];
      case "i64": return h.H64[a >> 3]; case "u64": return h.U64[a >> 3]; case "f32": return h.F32[a >> 2]; case "f64": return h.F64[a >> 3];
    }
    return null;
  }
  show(t, a) {
    const v = this.read(t, a);
    if (t.k === "i8" || t.k === "u8") return `${charText(v)} ${v}`;
    if (t.k === "f32") return String(+v.toPrecision(7));
    if (t.k === "f64") return String(+v.toPrecision(12));
    if (t.k === "ptr") return v === 0 ? "NULL" : this.target(v, t.to) || "0x" + v.toString(16).toUpperCase();
    return String(v);
  }
  target(addr, to) {
    if (to.k === "i8" && addr >= 4096) { const s = this.cstr(addr); if (s.length && s.length < 40 && s.every((c) => c >= 32)) return `"${dec.decode(s)}"`; }
    for (const v of this.live()) {
      if (addr < v.addr || addr >= v.addr + Math.max(v.type.size, 1)) continue;
      if (v.type.k === "arr") return `→ ${v.name}[${Math.floor((addr - v.addr) / v.type.of.size)}]`;
      return `→ ${v.name}`;
    }
    return "";
  }
  live() {
    const list = [];
    const frames = this.frames || [];
    for (let i = frames.length - 1; i >= 0; i--) for (const v of frames[i].vars || []) list.push({ name: v.name, type: v.type, addr: v.global ? v.addr : frames[i].b + v.off });
    for (const v of this.unit.globals) list.push({ name: v.name, type: v.type, addr: v.addr });
    return list;
  }
  /** Values of everything visible in a frame, ready to draw. */
  watch(vars, b) {
    return vars.map((v) => {
      let addr = v.global ? v.addr : b + v.off, t = v.type;
      if (v.vla) { addr = this.heap.U32[addr >> 2]; }
      return this.view(v.name, t, addr);
    });
  }
  view(name, t, addr, depth = 0) {
    const o = { name, type: typeName(t), addr };
    if (t.k === "arr") {
      const n = t.n ?? 0;
      if (t.of.size === 1 && t.of.k === "i8") { const raw1 = this.heap.U8.subarray(addr, addr + n); const e = raw1.indexOf(0); o.text = e > 0 || raw1[0] === 0 ? dec.decode(raw1.subarray(0, Math.max(0, e))) : ""; }
      if (t.of.k === "arr" && t.of.of.size && !isStruct(t.of.of)) o.rows = Array.from({ length: Math.min(n, 12) }, (_, i) => this.view(`${name}[${i}]`, t.of, addr + i * t.of.size, depth + 1).cells);
      else if (isStruct(t.of)) o.kids = depth < 2 ? Array.from({ length: Math.min(n, 8) }, (_, i) => this.view(`[${i}]`, t.of, addr + i * t.of.size, depth + 1)) : [];
      else o.cells = Array.from({ length: Math.min(n, 48) }, (_, i) => (t.of.k === "i8" ? charText(this.heap.H8[addr + i]) : this.show(t.of, addr + i * t.of.size)));
      o.more = Math.max(0, n - 48);
    } else if (isStruct(t)) o.kids = depth < 2 ? (t.fields || []).map((f) => this.view(f.name, f.type, addr + f.off, depth + 1)) : [];
    else { o.value = this.show(t, addr); if (t.k === "ptr") { o.points = this.heap.U32[addr >> 2]; } }
    return o;
  }
}

const M = Math;
for (const f of ["sqrt", "sin", "cos", "tan", "asin", "acos", "atan", "sinh", "cosh", "tanh", "exp", "log", "log10", "log2", "ceil", "floor", "trunc", "cbrt", "atan2", "hypot"]) Machine.prototype[f] = M[f];
Object.assign(Machine.prototype, {
  fabs: M.abs, round: (x) => M.sign(x) * M.round(M.abs(x)), pow: (a, b) => a ** b, fmod: (a, b) => a % b, fmax: M.max, fmin: M.min,
  sqrtf: (x) => M.fround(M.sqrt(x)), sinf: (x) => M.fround(M.sin(x)), cosf: (x) => M.fround(M.cos(x)), fabsf: M.abs, floorf: M.floor, ceilf: M.ceil, powf: (a, b) => M.fround(a ** b),
});

const bin = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);
const raw = (b) => { let s = ""; for (const c of b) s += String.fromCharCode(c); return s; };
const charText = (v) => (v === 0 ? "'\\0'" : v === 10 ? "'\\n'" : v === 9 ? "'\\t'" : v >= 32 && v < 127 ? `'${String.fromCharCode(v)}'` : "'?'");
const expo = (x, p) => x.toExponential(Math.min(p, 100)).replace(/e([+-])(\d)$/, "e$10$2");

/** Exact %f: JS toFixed stops being exact at 1e21 and rounds ties from the binary value correctly below it. */
function fixed(x, p) {
  if (x < 1e21) return x.toFixed(Math.min(p, 100));
  return BigInt(x).toString() + (p ? "." + "0".repeat(p) : "");
}
export { T };
