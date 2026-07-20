// Posts are Markdown files. Every runnable C sample is run at build time, and the build stops if the
// output printed in the post is not what the program prints.
import fs from "node:fs";
import path from "node:path";
import { esc, src, box, drawing } from "./layout.mjs";
import { judge, normal } from "../engine/index.js";
const dir = path.resolve(import.meta.dirname, "../content/blog");
const inline = (s) => esc(s).replace(/&quot;/g, '"').replace(/`([^`]+)`/g, (_, c) => `<code>${c}</code>`).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
async function render(md, name) {
  const out = []; let last = null;
  for (const b of md.replace(/\r/g, "").split(/^(```\w*\n[\s\S]*?\n```)$/m).flatMap((x) => (x.startsWith("```") ? [x] : x.split(/\n{2,}/))).map((x) => x.replace(/^\n+|\s+$/g, "")).filter(Boolean)) {
    if (b.startsWith("```")) {
      const [, kind, code] = /^```(\w*)\n([\s\S]*?)\n?```$/.exec(b) || (() => { throw new Error(`${name}: broken code block\n${b}`); })();
      if (kind === "out") { if (last) { const r = await judge(last, "", { sync: true }); if (normal(r.out) !== normal(code)) throw new Error(`${name}: the post says\n${code}\nbut the program prints\n${r.out}${r.errors ? JSON.stringify(r.errors) : ""}`); last = null; } out.push(`<div class="pane" style="min-height:0;margin-bottom:1.3em"><pre class="out">${esc(code)}</pre></div>`); }
      else if (kind === "c") { last = /\bmain\s*\(/.test(code) ? code : null; out.push(last ? box(code) : src(code)); } else { last = null; out.push(kind === "text" ? `<pre class="algo">${esc(code)}</pre>` : box(code, { lang: kind, open: false })); }
    } else if (b.startsWith("### ")) out.push(`<h3>${inline(b.slice(4))}</h3>`);
    else if (b.startsWith("## ")) out.push(`<h2>${inline(b.slice(3))}</h2>`);
    else if (b.startsWith("!draw ")) { const [n, ...alt] = b.slice(6).split(" "); out.push(`<div style="margin:0 0 1.4em;border:3px solid var(--line)">${drawing(n, alt.join(" "))}</div>`); }
    else if (/^- /.test(b)) out.push(`<ul>${b.split(/\n(?=- )/).map((l) => `<li>${inline(l.slice(2))}</li>`).join("")}</ul>`);
    else if (/^\d+\. /.test(b)) out.push(`<ol>${b.split(/\n(?=\d+\. )/).map((l) => `<li>${inline(l.replace(/^\d+\. /, ""))}</li>`).join("")}</ol>`);
    else if (/^\|/.test(b)) { const r = b.split("\n").map((l) => l.replace(/^\||\|$/g, "").split("|").map((c) => inline(c.trim()))); out.push(`<div class="tscroll"><table><thead><tr>${r[0].map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${r.slice(2).map((l) => `<tr>${l.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`); }
    else out.push(`<p>${inline(b.replace(/\n/g, " "))}</p>`);
  }
  return out.join("\n");
}
export const posts = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".md")).sort()) {
  const [, head, md] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(fs.readFileSync(path.join(dir, f), "utf8").replace(/\r/g, ""));
  const m = Object.fromEntries(head.split("\n").map((l) => [l.slice(0, l.indexOf(":")), l.slice(l.indexOf(":") + 1).trim()]));
  const slug = f.replace(/^\d+-|\.md$/g, "");
  posts.push({ ...m, slug, path: `/blog/${slug}/`, md, html: await render(md, f), mins: Math.max(2, Math.round(md.split(/\s+/).length / 210)) });
}
