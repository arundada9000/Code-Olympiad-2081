// One small highlighter for the four contest languages, used at build time and in the editor.
const K = {
  c: "auto break case char const continue default do double else enum extern float for goto if int long register return short signed sizeof static struct switch typedef union unsigned void volatile while NULL",
  java: "abstract boolean break byte case catch char class continue default do double else enum extends final finally float for if implements import instanceof int interface long new null package private protected public return short static super switch this throw throws try void while true false",
  javascript: "async await break case catch class const continue default delete do else export extends false finally for from function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while yield",
  python: "and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield",
};
const sets = Object.fromEntries(Object.entries(K).map(([k, v]) => [k, new Set(v.split(" "))]));
const e = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const RE = {
  c: /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(^[ \t]*#[^\n]*)|(\b(?:0[xX][\da-fA-F]+|\d+\.?\d*(?:[eE][+-]?\d+)?)[uUlLfF]*\b)|([A-Za-z_]\w*)/gm,
  js: /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?)|(^#![^\n]*)|(\b(?:0[xX][\da-fA-F]+|\d+\.?\d*(?:[eE][+-]?\d+)?)[a-zA-Z]?\b)|([A-Za-z_$][\w$]*)/gm,
  python: /(#[^\n]*)|("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|[fr]?"(?:\\.|[^"\\\n])*"?|[fr]?'(?:\\.|[^'\\\n])*'?)|(^[ \t]*@\w+)|(\b\d+\.?\d*(?:[eE][+-]?\d+)?\b)|([A-Za-z_]\w*)/gm,
};
export function hl(code, lang = "c") {
  const re = RE[lang === "c" ? "c" : lang === "python" ? "python" : "js"], kw = sets[lang] || sets.c;
  let out = "", at = 0;
  re.lastIndex = 0;
  for (let m; (m = re.exec(code)); ) {
    if (!m[0]) { re.lastIndex++; continue; }
    const c = m[1] ? "c" : m[2] ? "s" : m[3] ? "p" : m[4] ? "n" : kw.has(m[5]) ? "k" : "";
    if (!c) continue;
    out += e(code.slice(at, m.index)) + `<span class="${c}">${e(m[0])}</span>`;
    at = m.index + m[0].length;
  }
  return out + e(code.slice(at));
}
export const LANG = { c: "C", java: "Java", javascript: "JavaScript", python: "Python" };
