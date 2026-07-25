// Lexer and preprocessor. Turns C source into a flat token list with macros expanded.

export class CError extends Error {
  constructor(message, line, hint = "") {
    super(message);
    this.name = "CError";
    this.line = line;
    this.hint = hint;
  }
}

const PUNCT = [
  "<<=", ">>=", "...", "->", "++", "--", "<<", ">>", "<=", ">=", "==", "!=", "&&", "||",
  "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "##",
  "{", "}", "(", ")", "[", "]", ";", ",", ".", "+", "-", "*", "/", "%", "&", "|", "^", "~",
  "!", "<", ">", "=", "?", ":", "#",
];

export const KEYWORDS = new Set(
  ("auto break case char const continue default do double else enum extern float for goto if int long " +
    "register return short signed sizeof static struct switch typedef union unsigned void volatile while " +
    "inline bool _Bool").split(" "),
);

const ESC = { n: 10, t: 9, r: 13, a: 7, b: 8, f: 12, v: 11, "\\": 92, "'": 39, '"': 34, "?": 63, e: 27 };
const enc = new TextEncoder();

export const HEADERS = new Set([
  "stdio.h", "stdlib.h", "string.h", "math.h", "ctype.h", "conio.h", "graphics.h", "dos.h",
  "limits.h", "float.h", "time.h", "stdbool.h", "stddef.h", "stdint.h", "assert.h", "windows.h",
]);

function unescape(src, i, line) {
  // src[i] is the character after the backslash
  const c = src[i];
  if (c === "x") {
    let j = i + 1, v = 0;
    while (/[0-9a-f]/i.test(src[j] || "")) v = v * 16 + parseInt(src[j++], 16);
    return [v & 255, j];
  }
  if (c >= "0" && c <= "7") {
    let j = i, v = 0;
    while (j < i + 3 && src[j] >= "0" && src[j] <= "7") v = v * 8 + +src[j++];
    return [v & 255, j];
  }
  if (c in ESC) return [ESC[c], i + 1];
  throw new CError(`Unknown escape sequence '\\${c}'`, line, "Common ones are \\n for a new line, \\t for a tab and \\\\ for a backslash.");
}

export function tokenize(src) {
  const out = [];
  let i = 0, line = 1, bol = true;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === "\n") { line++; i++; bol = true; continue; }
    if (c === "\\" && (src[i + 1] === "\n" || (src[i + 1] === "\r" && src[i + 2] === "\n"))) {
      i += src[i + 1] === "\r" ? 3 : 2; line++; out.contLine = line; continue;
    }
    if (c === " " || c === "\t" || c === "\r" || c === "\u00a0") { i++; continue; }
    if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; continue; }
    if (c === "/" && src[i + 1] === "*") {
      const at = line;
      i += 2;
      while (i < n && !(src[i] === "*" && src[i + 1] === "/")) { if (src[i] === "\n") line++; i++; }
      if (i >= n) throw new CError("Unexpected end of file in comment", at, "A /* comment was opened here and never closed with */.");
      i += 2;
      continue;
    }
    const t = { line, bol, pos: i, sp: i > 0 && /\s/.test(src[i - 1]) };
    bol = false;
    if (/[A-Za-z_]/.test(c)) {
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_]/.test(src[j])) j++;
      t.v = src.slice(i, j); t.k = "id"; i = j;
    } else if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] || ""))) {
      const m = /^(0[xX][0-9a-fA-F]+|0[bB][01]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)([uUlLfF]*)/.exec(src.slice(i, i + 80));
      const body = m[1], suf = m[2].toLowerCase();
      if (/[A-Za-z_]/.test(src[i + m[0].length] || "")) throw new CError("Declaration syntax error", line, "A name can't start with a digit.");
      t.v = m[0];
      if (!/^0[xb]/i.test(body) && (/[.eE]/.test(body) || suf.includes("f"))) {
        t.k = "num"; t.val = parseFloat(body); t.nt = suf.includes("f") ? "f32" : "f64";
      } else {
        const big = /^0\d/.test(body) ? BigInt("0o" + body.slice(1)) : BigInt(body);
        t.k = "num";
        const u = suf.includes("u"), ll = suf.includes("ll");
        if (ll || big > 0xffffffffn) { t.nt = u || big > 0x7fffffffffffffffn ? "u64" : "i64"; t.val = BigInt.asUintN(64, big); }
        else { t.nt = u || big > 0x7fffffffn ? (u || /^0/.test(body) ? "u32" : "i64") : "i32"; t.val = t.nt === "i64" ? big : Number(big); }
      }
      i += m[0].length;
    } else if (c === '"') {
      const bytes = [];
      let j = i + 1;
      for (;;) {
        if (j >= n || src[j] === "\n") throw new CError("Unterminated string or character constant", line, 'This text has an opening " but no closing one on the same line.');
        if (src[j] === '"') break;
        if (src[j] === "\\") {
          if (src[j + 1] === "\n") { j += 2; line++; continue; }
          const [v, k] = unescape(src, j + 1, line); bytes.push(v); j = k;
        } else {
          const ch = String.fromCodePoint(src.codePointAt(j));
          bytes.push(...enc.encode(ch)); j += ch.length;
        }
      }
      t.k = "str"; t.bytes = bytes; t.v = src.slice(i, j + 1); i = j + 1;
    } else if (c === "'") {
      let v, j;
      if (src[i + 1] === "\\") [v, j] = unescape(src, i + 2, line);
      else { v = src.charCodeAt(i + 1); j = i + 2; }
      if (src[j] !== "'") throw new CError("Character constant must be one or two characters long", line, 'Single quotes hold one character, like \'A\'. Use double quotes for text, like "ABC".');
      t.k = "num"; t.nt = "i32"; t.val = (v << 24) >> 24; t.v = src.slice(i, j + 1); i = j + 1;
    } else {
      const p = PUNCT.find((x) => src.startsWith(x, i));
      if (!p) {
        const smart = { "“": '"', "”": '"', "‘": "'", "’": "'", "–": "-", "×": "*", "≤": "<=", "≥": ">=" }[c];
        throw new CError(`Illegal character '${c}'`, line, smart ? `This looks pasted from a document. Type ${smart} from the keyboard instead.` : "C doesn't use this character outside of text in quotes.");
      }
      t.k = "p"; t.v = p; i += p.length;
    }
    out.push(t);
  }
  return out;
}

const PREDEF = `
#define NULL 0
#define EOF (-1)
#define INT_MAX 2147483647
#define INT_MIN (-2147483647-1)
#define UINT_MAX 4294967295u
#define LONG_MAX 2147483647
#define LONG_MIN (-2147483647-1)
#define LLONG_MAX 9223372036854775807ll
#define LLONG_MIN (-9223372036854775807ll-1)
#define CHAR_MAX 127
#define CHAR_MIN (-128)
#define SHRT_MAX 32767
#define SHRT_MIN (-32768)
#define RAND_MAX 32767
#define FLT_MAX 3.402823466e+38
#define DBL_MAX 1.7976931348623157e+308
#define DBL_EPSILON 2.220446049250313e-16
#define FLT_EPSILON 1.192092896e-07
#define M_PI 3.14159265358979323846
#define M_E 2.7182818284590452354
#define EXIT_SUCCESS 0
#define EXIT_FAILURE 1
#define CLOCKS_PER_SEC 1000
#define true 1
#define false 0
#define stdin 0
#define stdout 1
#define stderr 2
#define DETECT 0
#define COPY_PUT 0
#define XOR_PUT 1
#define OR_PUT 2
#define AND_PUT 3
#define NOT_PUT 4
#define VGA 9
#define VGAHI 2
#define grOk 0
#define BLACK 0
#define BLUE 1
#define GREEN 2
#define CYAN 3
#define RED 4
#define MAGENTA 5
#define BROWN 6
#define LIGHTGRAY 7
#define DARKGRAY 8
#define LIGHTBLUE 9
#define LIGHTGREEN 10
#define LIGHTCYAN 11
#define LIGHTRED 12
#define LIGHTMAGENTA 13
#define YELLOW 14
#define WHITE 15
#define BLINK 128
#define EMPTY_FILL 0
#define SOLID_FILL 1
#define LINE_FILL 2
#define LTSLASH_FILL 3
#define SLASH_FILL 4
#define BKSLASH_FILL 5
#define LTBKSLASH_FILL 6
#define HATCH_FILL 7
#define XHATCH_FILL 8
#define INTERLEAVE_FILL 9
#define WIDE_DOT_FILL 10
#define CLOSE_DOT_FILL 11
#define SOLID_LINE 0
#define DOTTED_LINE 1
#define CENTER_LINE 2
#define DASHED_LINE 3
#define NORM_WIDTH 1
#define THICK_WIDTH 3
#define DEFAULT_FONT 0
#define TRIPLEX_FONT 1
#define SMALL_FONT 2
#define SANS_SERIF_FONT 3
#define GOTHIC_FONT 4
#define HORIZ_DIR 0
#define VERT_DIR 1
#define LEFT_TEXT 0
#define CENTER_TEXT 1
#define RIGHT_TEXT 2
#define BOTTOM_TEXT 0
#define TOP_TEXT 2
`;

let predefCache;
function predefined() {
  if (!predefCache) {
    predefCache = new Map();
    for (const l of PREDEF.trim().split("\n")) {
      const [, name, body] = /^#define (\w+) (.*)$/.exec(l);
      predefCache.set(name, { body: tokenize(body), pre: true });
    }
  }
  return new Map(predefCache);
}

/** Runs the preprocessor. Returns { toks, headers, warnings }. */
export function preprocess(src) {
  const raw = tokenize(src);
  const macros = predefined();
  const headers = new Set();
  const out = [];
  const conds = []; // {on, taken}
  const lines = src.split("\n");
  const active = () => conds.every((c) => c.on);
  let i = 0;

  const expand = (toks, hide) => {
    const res = [];
    for (let k = 0; k < toks.length; k++) {
      const t = toks[k];
      const m = t.k === "id" && !hide.has(t.v) ? macros.get(t.v) : null;
      if (t.k === "id" && t.v === "__LINE__") { res.push({ ...t, k: "num", nt: "i32", val: t.line }); continue; }
      if (!m) { res.push(t); continue; }
      const h2 = new Set(hide).add(t.v);
      if (!m.params) {
        res.push(...expand(m.body.map((b) => ({ ...b, line: t.line })), h2));
        continue;
      }
      if (toks[k + 1]?.v !== "(" || toks[k + 1].k !== "p") { res.push(t); continue; }
      let depth = 0, j = k + 1;
      const args = [[]];
      for (; j < toks.length; j++) {
        const a = toks[j];
        if (a.k === "p" && a.v === "(") { if (depth++) args.at(-1).push(a); }
        else if (a.k === "p" && a.v === ")") { if (!--depth) break; args.at(-1).push(a); }
        else if (a.k === "p" && a.v === "," && depth === 1) args.push([]);
        else args.at(-1).push(a);
      }
      if (j >= toks.length) throw new CError(`Macro '${t.v}' is missing a )`, t.line);
      if (m.params.length !== args.length && !(m.params.length === 0 && args[0].length === 0))
        throw new CError(`Wrong number of arguments for macro '${t.v}'`, t.line);
      const ex = args.map((a) => expand(a, hide));
      const body = [];
      for (let q = 0; q < m.body.length; q++) {
        const b = m.body[q];
        if (b.v === "#" && b.k === "p") {
          const a = args[m.params.indexOf(m.body[q + 1]?.v)];
          if (a) { const s = a.map((x, z) => (z && x.sp ? " " : "") + x.v).join(""); body.push({ k: "str", bytes: [...enc.encode(s)], v: JSON.stringify(s), line: t.line }); q++; continue; }
        }
        const p = b.k === "id" ? m.params.indexOf(b.v) : -1;
        if (p >= 0) body.push(...ex[p].map((x) => ({ ...x, line: t.line })));
        else body.push({ ...b, line: t.line });
      }
      res.push(...expand(body, h2));
      k = j;
    }
    return res;
  };

  while (i < raw.length) {
    const t = raw[i];
    if (!(t.k === "p" && t.v === "#" && t.bol)) {
      if (active()) out.push(t);
      i++;
      continue;
    }
    // gather the directive: every token until one that begins a fresh line
    let j = i + 1;
    while (j < raw.length && !raw[j].bol) j++;
    const d = raw.slice(i + 1, j);
    const name = d[0]?.v;
    const rest = d.slice(1);
    i = j;
    if (name === "ifdef" || name === "ifndef") {
      const on = macros.has(rest[0]?.v) === (name === "ifdef");
      conds.push({ on, taken: on }); continue;
    }
    if (name === "if") { const on = active() && !!evalCond(rest, macros, expand); conds.push({ on, taken: on }); continue; }
    if (name === "elif") { const c = conds.at(-1); if (!c) throw new CError("Misplaced elif directive", t.line); c.on = !c.taken && !!evalCond(rest, macros, expand); c.taken ||= c.on; continue; }
    if (name === "else") { const c = conds.at(-1); if (!c) throw new CError("Misplaced else directive", t.line); c.on = !c.taken; c.taken = true; continue; }
    if (name === "endif") { if (!conds.pop()) throw new CError("Misplaced endif directive", t.line); continue; }
    if (!active()) continue;
    if (name === "include") {
      const text = lines[t.line - 1];
      const m = /#\s*include\s*([<"])([^>"]*)([>"])?/.exec(text);
      if (!m || !m[3]) throw new CError("Bad file name format in include directive", t.line, "Write it like #include <stdio.h>.");
      const h = m[2].trim().toLowerCase();
      if (!HEADERS.has(h)) throw new CError(`Unable to open include file '${m[2]}'`, t.line, h === "iostream" ? "That is a C++ header. This compiler runs C: use <stdio.h> with printf and scanf." : `Available here: ${[...HEADERS].slice(0, 9).join(", ")}.`);
      headers.add(h);
      continue;
    }
    // an #include <a.h> line lexes its path as tokens, everything else below is ordinary
    flush(out);
    if (name === "define") {
      const id = rest[0];
      if (!id || id.k !== "id") throw new CError("Define directive needs an identifier", t.line, "Write it like #define MAX 100.");
      if (rest[1]?.v === "(" && rest[1].k === "p" && !rest[1].sp) {
        const close = rest.findIndex((x) => x.v === ")" && x.k === "p");
        const params = rest.slice(2, close).filter((x) => x.k === "id").map((x) => x.v);
        macros.set(id.v, { params, body: rest.slice(close + 1) });
      } else macros.set(id.v, { body: rest.slice(1) });
      continue;
    }
    if (name === "undef") { macros.delete(rest[0]?.v); continue; }
    if (name === "pragma" || name === undefined) continue;
    if (name === "error") throw new CError("Error directive: " + rest.map((x) => x.v).join(" "), t.line);
    throw new CError(`Unknown preprocessor directive '${name}'`, t.line);
  }
  if (conds.length) throw new CError("Unexpected end of file in conditional", lines.length, "An #if or #ifdef was never closed with #endif.");

  // Macros see only definitions above them, so text is expanded in runs between directives.
  flush(out);
  function flush(list) {
    const from = list.done || 0;
    if (from >= list.length) return;
    const run = list.splice(from);
    list.push(...expand(run, new Set()));
    list.done = list.length;
  }
  out.push({ k: "eof", v: "<end of file>", line: lines.length });
  return { toks: out, headers };
}

function evalCond(toks, macros, expand) {
  const t2 = [];
  for (let i = 0; i < toks.length; i++) {
    if (toks[i].v === "defined") {
      const par = toks[i + 1]?.v === "(";
      const nm = toks[i + (par ? 2 : 1)]?.v;
      t2.push({ k: "num", v: macros.has(nm) ? "1" : "0" });
      i += par ? 3 : 1;
    } else t2.push(toks[i]);
  }
  const js = expand(t2, new Set()).map((t) => (t.k === "num" ? String(t.val ?? t.v) : t.k === "id" ? "0" : t.v));
  if (!js.every((s) => /^(\d+|[-+*/%()<>!&|]|[<>=!]=|&&|\|\|)$/.test(s))) return 0;
  try { return Function(`return (${js.join(" ")})`)(); } catch { return 0; }
}
