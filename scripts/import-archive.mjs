// One-off importer: lifts the original questions and code out of the 2025 site into src/data/*.json.
// The JSON it writes is committed; rerun only if the archive changes.
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const old = fs.existsSync(path.join(root, "archive/site-2025/index.html")) ? path.join(root, "archive/site-2025") : root;
const H = (f) => fs.readFileSync(path.join(old, "assets/html", f + ".html"), "utf8");
const list = (f) => (0, eval)(H(f).match(/const questions\s*=\s*(\[[\s\S]*?\n\s*\]);/)[1]);
const C = path.join(root, "Complete questions and answers/Output predicion all language codes/Codes");
const save = (n, d) => fs.writeFileSync(path.join(root, "src/data", n), JSON.stringify(d, null, 1) + "\n");

// Output prediction: which source file each numbered photo shows.
const alpha = (dir, ext) => fs.readdirSync(path.join(C, dir)).filter((f) => f.endsWith(ext)).sort().map((f) => f.slice(0, -ext.length));
const pick = (names) => names;
const map = {
  c: { a: pick([..."123456789"].concat("10")), b: ["11", "12", "13", "14", "15", "16", "17", "18", "20", "21"], final: Array.from({ length: 16 }, (_, i) => String(24 + i)) },
  java: {
    a: ["abstract-class", "array-index-out-of-bounds", "arrraylisting-and-indexing", "boolean-short-circuit", "constructor-chaining", "constructor-overloading", "default-values-in-array", "final-keyword", "for-each-loop", "implicit-type-conversion"],
    b: ["inheritance", "interface-implementation", "multiple-static-blocks", "nested-try-catch", "null-with-overload", "overriding-vs-overloading", "recursion", "sb-with-reverse", "static-block", "string-comparison"],
    final: [...Array.from({ length: 10 }, (_, i) => "final/" + (21 + i)), "variable-scope-in-loops", "switch-statement-with-string", "new1", "new2", "new4", "new5"],
  },
  python: {
    a: ["boolean-logic", "boolean-operation", "checking-membership-in-list", "class-and-object", "dictionary-comprehension", "dictionary-get-method", "dictionary-operations", "enumerate", "exception-handling", "function-argument-unpacking"],
    b: ["function-parameters", "lambda-function-with-map", "lambda-function", "list-comprehension", "list-indexing", "list-multiplication", "list-sorting-with-lambda", "list-sorting", "list-styling", "modifying-listiduring-iteration"],
    final: ["zip-and-iteration", "unpacking", "tuples-and-immutability", "tange-and-list", "string-slicing", "string-multiplication", "string-indexing", "string-formatting", "string-concatenation-with-join", "set-operations2", "set-operations", "recursive-function2", "recursive-function", "nested-loops", "nested-function", "nested-dictionaries"],
  },
  javascript: {
    a: ["array-destructuring", "array-methods", "array-prototype-find", "arrow-function-this", "callback-and-asynchronous", "chaining-promises", "default-parameters", "event-loop-order", "function-scope", "iife"],
    b: ["logical-operators", "map-object", "nullish-coalescing-operator", "object-copy-with-spread", "object-destructuring", "object-reference", "promises", "rest-parameters", "spread-operator", "strict-equality"],
    final: [...Array.from({ length: 14 }, (_, i) => "final/" + (21 + i)), "string-manipulation", "strict-mode"],
  },
};
const ext = { c: ".c", java: ".java", python: ".py", javascript: ".js" };
const strip = (src, lang) => {
  const cm = lang === "python" ? "#" : "//";
  let lines = src.replace(/\r\n/g, "\n").replace(/\/\*[\s\S]*?\*\//g, (m) => (/Output|possibil|ptr is init|^\/\*\s*\d/.test(m) ? "" : m)).split("\n");
  // drop the answer comments written at the foot of each file, keep comments inside the program
  while (lines.length && (lines.at(-1).trim() === "" || lines.at(-1).trim().startsWith(cm))) lines.pop();
  lines = lines.map((l) => (lang === "python" && /#\s*Output/.test(l) ? l.replace(/\s*#.*$/, "") : l.trimEnd()));
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
};
const typed = fs.readFileSync(path.join(root, "src/data/typed-from-photos.txt"), "utf8").replace(/\r\n/g, "\n");
const fromPhoto = {};
for (const m of typed.matchAll(/^=== (\w+) (\d+)\n([\s\S]*?)(?=^=== |\s*$(?![\s\S]))/gm)) fromPhoto[`${m[1]}/${m[2]}`] = m[3].trim() + "\n";
const output = [];
for (const lang of Object.keys(map)) for (const group of ["a", "b", "final"]) map[lang][group].forEach((n, i) => {
  const no = { a: 1, b: 11, final: 21 }[group] + i;
  const code = n.startsWith("final/") ? fromPhoto[`${lang}/${no}`] : strip(fs.readFileSync(path.join(C, lang, n + ext[lang]), "utf8"), lang);
  if (!code) throw new Error(`missing ${lang} ${no}`);
  output.push({ id: `${group}-${lang}-${no}`, group, lang, no, code });
});
save("output.json", output);

const core = [["a", "groupACore"], ["b", "groupBCore"], ["final", "FinalCore"]].flatMap(([group, f]) => list(f).map((q, i) => ({ group, no: i + 1, title: q.title, text: q.description, examples: q.examples, constraints: q.constraints.map((s) => s.trim()).filter((s) => s !== "None") })));
save("core.json", core);
save("written.json", [["a", "written"], ["b", "groupBwritten"], ["final", "finalwritten"]].flatMap(([group, f]) => list(f).map((q, i) => ({ group, no: i + 1, title: q.title, text: q.description.replace(/\s+/g, " ").trim() }))));

const dec = (s) => s.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;?/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const d = H("demo-questions");
const blocks = [...d.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)].map((m) => dec(m[1]).replace(/\r/g, "").replace(/\\\\n/g, "\\n").trim());
const titles = [...d.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => dec(m[1]).replace(/\s+/g, " ").trim());
save("demo-raw.json", { titles, blocks });
console.log(output.length, core.length, blocks.length, blocks.map((b) => b.length).join(" "));
