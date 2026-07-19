// Joins the question files into one list with addresses, ready for pages and search.
import fs from "node:fs";
import path from "node:path";
import { extra, program } from "../data/core-extra.mjs";
import { answers as written } from "../data/written-answers.mjs";
import { judge } from "../engine/index.js";
import { GROUP } from "./facts.mjs";
import { esc, LANG } from "./layout.mjs";
const root = path.resolve(import.meta.dirname, "../..");
export const read = (f) => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
const J = (n) => JSON.parse(read(`src/data/${n}.json`));
const answers = J("answers"), tests = J("core-tests");
const why = Object.fromEntries(read("src/data/why.txt").trim().split("\n").map((l) => { const i = l.indexOf("|"); return [l.slice(0, i), l.slice(i + 1)]; }));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const old2025 = fs.existsSync(path.join(root, "archive/site-2025")) ? "archive/site-2025/" : "";

export const core = J("core").map((q) => {
  const x = extra[q.group][q.no - 1], id = `${q.group}-${q.no}`;
  const oldFile = x.old && path.join(root, "Complete questions and answers/Core Programming all codes in c", x.old);
  return { ...q, ...x, id: `core-${id}`, slug: slug(q.title), url: `/rounds/core/${slug(q.title)}/`, tests: tests[id], start: program(x, null), solution: program(x, x.sol), file: (slug(q.title).replace(/-/g, "").slice(0, 8) + ".C").toUpperCase(), old: oldFile && fs.existsSync(oldFile) ? fs.readFileSync(oldFile, "utf8").replace(/\r\n/g, "\n").replace(/^For \w+ , p will.*\n/m, "").trim() : null };
});
if (new Set(core.map((q) => q.slug)).size !== core.length) throw new Error("two questions share an address");
// 2025 key entries that real compilers disagree with
const NOTES = { "b-python-13": "The 2025 answer key said 9 16. Python prints 9 4.", "final-java-25": "The 2025 answer key said Arithmetic Operation. The program prints Arithmetic Exception.", "final-java-22": "The 2025 answer key left out the : 10 at the end." };
export const output = J("output").map((q) => { let w = why[q.id]; const ub = w.startsWith("!"); if (ub) w = w.slice(1); return { ...q, out: answers[q.id].out, why: w, ub, note: NOTES[q.id], set: `/rounds/output/${q.group}-${q.lang}/`, url: `/rounds/output/${q.group}-${q.lang}/#q${q.no}` }; });
for (const k in NOTES) if (!output.some((q) => q.id === k)) throw new Error("note for a question that doesn't exist: " + k);
export const writtenQ = J("written").map((q) => { const id = `${q.group}-${q.no}`, a = written[id].same ? { ...written[written[id].same], ...written[id] } : written[id]; return { ...q, ...a, title: q.title.replace("Krushkal's", "Kruskal's").replace("DeQueue", "Dequeue"), id: `written-${id}`, url: `/rounds/written/${q.group}/#q${q.no}` }; });
export const sets = ["a", "b", "final"].flatMap((g) => ["c", "java", "javascript", "python"].map((l) => ({ g, l, url: `/rounds/output/${g}-${l}/`, list: output.filter((q) => q.group === g && q.lang === l) })));
export const design = [
  { id: "design-a", key: "a", title: "Group A design", round: true, file: "Complete questions and answers/Questions/Group A/Design/Group A.png", colors: ["#161b22", "#101317", "#58a6ff", "#c9d1d9", "#ff7b72", "#21262d"], about: "A dark landing page: logo and links on top, a glowing headline, then rows of skills and projects.", tips: ["Flexbox with space-between handles the header.", "The glow on the headline is a text-shadow with a large blur.", "Skill chips are one flex row with a gap, centred."] },
  { id: "design-b", key: "b", title: "Group B design", round: true, file: "Complete questions and answers/Questions/Group B/Design/Group B.png", colors: ["#1e1e2f", "#2d2d44", "#29b6f6", "#ff9800", "#e0e0e0", "#1ca8dd"], about: "A centred hero with a button, three feature cards under it, and a quiet footer.", tips: ["Three cards: grid with three equal columns.", "The logo is two spans with two colours.", "margin-top: auto pushes the footer down."] },
  { id: "design-final", key: "final", title: "Final day design", round: true, html: "Complete questions and answers/Questions/Final Day/Design/finalDaydesign.html", colors: ["#343a40", "#495057", "#f8f9fa", "#ffffff", "#007bff", "#dddddd"], about: "A dashboard: header, fixed side menu, four number cards, a task list and a footer.", tips: ["The side menu is 200px wide and the content starts at 220px.", "auto-fit with minmax(150px, 1fr) lays out the cards.", "A list with checkboxes needs list-style: none."] },
  { id: "design-form", key: "form", title: "Sign-up form", file: old2025 + "assets/Design/Form-min.png", colors: ["#007bff", "#d0314c", "#ffffff", "#adadad", "#2691d9", "#000000"], about: "The warm-up from before the contest: a centred card on a diagonal gradient.", tips: ["linear-gradient(120deg, …) fills the page.", "Centre the card with grid and place-items: center.", "Inputs have only a bottom border."] },
  { id: "design-modal", key: "modal", title: "Terms dialog", file: old2025 + "assets/Design/Modal-min.png", colors: ["#e66465", "#9198e5", "#ffffff", "#000000", "#dddddd", "#e66465"], about: "A dialog with a fixed header and footer, and a middle that scrolls.", tips: ["Three grid rows: auto 1fr auto.", "Only the middle row gets overflow: auto.", "Two buttons at the right: justify-content: flex-end."] },
].map((d) => ({ ...d, url: `/rounds/design/${d.key}/` }));

const raw = J("demo-raw");
const dedent = (s) => { const l = s.replace("<stdio.h>>", "<stdio.h>").split("\n"), n = Math.min(...l.slice(1).filter((x) => x.trim()).map((x) => /^ */.exec(x)[0].length)); return l.map((x, i) => (i ? x.slice(n) : x).trimEnd()).join("\n") + "\n"; };
const WHY = ["Any number except 0 counts as true, so the first branch runs.", "num++ hands over the old value first and adds one afterwards.", "One = sign stores 5 in x. The value of that is 5, which counts as true.", "Both sides of && are true, so the whole condition is.", "Counting starts at 0, so str[1] is the second letter.", "0 is the only number that counts as false.", "Changing x twice in one expression has no defined order in C. gcc prints 13 here. Another compiler may print 11, which is what the 2025 page said.", "a++ compares the old 10, ++b compares the new 21. Both match.", "i is compared first and lowered straight after, so the loop adds 9 + 8 + … + 0.", "x *= y++ multiplies by the old y, which is 2."];
export const warm = { core: [], output: [] };
for (let i = 0; i < 10; i++) { const code = dedent(raw.blocks[i]); warm.core.push({ title: raw.titles[i].replace(/^Question \d+: /, "").replace("the Fibonacci sequence up to a given number", "the first n Fibonacci numbers"), code, file: ["factorial", "prime", "reverse", "max", "sum", "fibonacci", "length", "vowels", "palindrome", "power"][i] + ".c" }); }
for (let i = 10; i < 20; i++) { const code = dedent(raw.blocks[i]); const r = await judge(code, "", { sync: true }); if (!r.ok) throw new Error("warm-up " + i); warm.output.push({ id: `warm-${i - 9}`, no: i - 9, lang: "c", group: "warm", code, out: r.out, why: WHY[i - 10], ub: i === 16 }); }

export const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
export const index = [
  ...core.map((q) => ({ id: q.id, r: "core", u: q.url, t: q.title })),
  ...output.map((q) => ({ id: q.id, r: "output", u: q.url, t: `${GROUP[q.group]}, ${LANG[q.lang]}, question ${q.no}` })),
  ...writtenQ.map((q) => ({ id: q.id, r: "written", u: q.url, t: q.title })),
  ...design.filter((d) => d.round).map((d) => ({ id: d.id, r: "design", u: d.url, t: d.title })),
];
export { GROUP, LANG, esc };
