// Builds the whole site into dist/.   node scripts/build.mjs
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import * as esbuild from "esbuild";
import { layout, strip, esc, RULES } from "../src/site/layout.mjs";
import { pages, old2025 } from "../src/site/pages.mjs";
import { core, output, writtenQ, design, index, GROUP, LANG } from "../src/site/content.mjs";
import { posts } from "../src/site/blog.mjs";
import { SITE, DEV, MOVED } from "../src/site/facts.mjs";
import { compile } from "../src/engine/index.js";

const t0 = performance.now();
const root = path.resolve(import.meta.dirname, ".."), dist = root + "/dist";
const put = (f, s) => { const p = path.join(dist, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const hash = (s) => crypto.createHash("sha256").update(s).digest("hex").slice(0, 10);
fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(root + "/public", dist, { recursive: true });

// scripts and styles
const js = await esbuild.build({ entryPoints: [root + "/src/client/app.js"], bundle: true, splitting: true, format: "esm", minify: true, target: "es2022", outdir: dist + "/a", entryNames: "[name]-[hash]", chunkNames: "[name]-[hash]", metafile: true, legalComments: "none" });
const app = "/" + path.relative(dist, path.resolve(Object.entries(js.metafile.outputs).find(([, o]) => o.entryPoint?.endsWith("client/app.js"))[0])).replace(/\\/g, "/");
const css = (await esbuild.transform(fs.readFileSync(root + "/src/styles/main.css", "utf8"), { loader: "css", minify: true, target: "es2022" })).code;
const cssFile = `/a/main-${hash(css)}.css`; put(cssFile, css);
const boot = fs.readFileSync(root + "/src/client/boot.js", "utf8").trim();

// fonts
const font = (pkg, file, to) => { fs.mkdirSync(dist + "/f", { recursive: true }); fs.copyFileSync(`${root}/node_modules/@fontsource/${pkg}/files/${file}`, `${dist}/f/${to}`); };
font("vt323", "vt323-latin-400-normal.woff2", "vt323.woff2");
for (const w of [400, 600]) { font("ibm-plex-sans", `ibm-plex-sans-latin-${w}-normal.woff2`, `plex-${w}.woff2`); font("ibm-plex-mono", `ibm-plex-mono-latin-${w}-normal.woff2`, `mono-${w}.woff2`); }

// programs the compiler can open
const samples = [["Start here", [["hello.c", "One line of output"], ["input.c", "Ask, then answer"], ["pointers.c", "Swap two numbers and walk an array"], ["bubble.c", "Bubble sort, best seen with Step"], ["list.c", "A stack made from a linked list"], ["hanoi.c", "Recursion with three pegs"], ["guess.c", "A guessing game"]], "samples"], ["Pictures and games", [["snake.c", "Arrow keys or swipe"], ["nepal.c", "The flag, built with geometry"], ["himal.c", "Mountains from recursion"], ["lab.c", "The picture on the front page"], ["cup.c", "First prize, with confetti"], ["night.c", "One in the morning"], ["bell.c", "Press a key to ring it"]], "drawings"]];
for (const d of ["samples", "drawings"]) for (const f of fs.readdirSync(`${root}/src/${d}`)) { const s = fs.readFileSync(`${root}/src/${d}/${f}`, "utf8").replace(/\r/g, ""); const c = compile(s); if (!c.ok) throw new Error(`${f}: ${c.errors[0].message}`); put("c/" + f, s); }
put("samples.json", JSON.stringify(samples.map(([name, l]) => ({ name, files: l.map(([f, about]) => ({ path: "/c/" + f, name: f.toUpperCase(), about })) }))));

// pages
const A = { css: cssFile, js: app, boot };
const seen = new Set();
for (const p of pages) {
  if (seen.has(p.path)) throw new Error("two pages at " + p.path);
  seen.add(p.path);
  if (!p.noindex && (p.desc.length < 60 || p.desc.length > 260)) console.warn(`description length ${p.desc.length}: ${p.path}`);
  put(p.path.endsWith("/") ? p.path + "index.html" : p.path, layout(p, A));
}
// search
const topicOf = Object.fromEntries(core.map((q) => [q.id, q]));
put("search.json", JSON.stringify([
  ...pages.filter((p) => !/404|offline|fight|\/core\/|\/output\/|\/blog\/./.test(p.path)).map((p) => ({ t: p.h || p.title, s: "Page", u: p.path, k: p.title + " " + p.desc })),
  ...posts.map((p) => ({ t: p.title, s: "Blog", u: p.path, k: p.tags + " " + p.desc })),
  ...index.map((q) => { const c = topicOf[q.id], o = output.find((x) => x.id === q.id), w = writtenQ.find((x) => x.id === q.id); return { t: q.t, s: c ? `Core, ${GROUP[c.group]}, ${c.topic}` : o ? "Output prediction" : w ? `Written, ${GROUP[w.group]}` : "Design", u: q.u, id: q.id, k: c ? c.text + " " + c.solution.replace(/\s+/g, " ") : o ? o.code.replace(/\s+/g, " ") : w ? strip(w.text) : "html css" }; }),
]));

// for search engines and for language models
const open = pages.filter((p) => !p.noindex);
put("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${open.map((p) => `<url><loc>${SITE.url}${p.path}</loc><lastmod>${p.lastmod || "2027-01-01"}</lastmod></url>`).join("\n")}\n</urlset>\n`);
put("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`);
const line = (p) => `- [${p.title}](${SITE.url}${p.path}): ${p.desc}`;
const head = `# Code Olympiad 2081\n\n> The question papers of Code Olympiad 2081, a student coding contest held on 16 January 2025 (3 Magh 2081) at Bhairahawa Multiple Campus, Nepal, with worked answers and a C compiler that runs in the browser.\n\nOrganised by BMC IT Club. Site designed and built by Arun Neupane (arundada9000), ${DEV.site}.\n\nFacts: 204 questions in four rounds. 36 core programming (C, with 185 tests), 144 output prediction (36 each in C, Java, JavaScript and Python), 21 written, 3 web design. Winners: Normies (Rs 16,000), CodeRed (Rs 8,000), GG Coders (Rs 4,000). The site is free, needs no account, and works offline.\n`;
put("llms.txt", `${head}\n## Main pages\n${open.filter((p) => /^\/[^/]*\/?$/.test(p.path)).map(line).join("\n")}\n\n## Core programming\n${open.filter((p) => p.path.includes("/core/")).map(line).join("\n")}\n\n## Output, written and design rounds\n${open.filter((p) => /\/(output|written|design)\//.test(p.path)).map(line).join("\n")}\n\n## Blog\n${posts.map(line).join("\n")}\n\n## More\n- [Full text](${SITE.url}/llms-full.txt): every question and answer in one file\n`);
put("llms-full.txt", `${head}\n# Core programming\n\n${core.map((q) => `## ${q.title} (${GROUP[q.group]}, question ${q.no})\n${q.text}\nInput: ${q.io.fmt}\nOutput: ${q.out}\nIdea: ${q.idea}\nCost: ${q.cost}\n\n\`\`\`c\n${q.solution.trim()}\n\`\`\`\nPage: ${SITE.url}${q.url}\n`).join("\n")}\n# Output prediction\n\n${output.map((q) => `## ${GROUP[q.group]}, ${LANG[q.lang]}, question ${q.no}\n\`\`\`${q.lang}\n${q.code.trim()}\n\`\`\`\nPrints: ${q.out.replace(/\0/g, "").trim() || "(nothing visible)"}\nWhy: ${q.why}${q.ub ? " (Depends on the compiler.)" : ""}\n`).join("\n")}\n# Written\n\n${writtenQ.map((q) => `## ${q.title} (${GROUP[q.group]}, question ${q.no})\nQuestion: ${strip(q.text)}\nAnswer: ${strip(q.html)}\n`).join("\n")}\n# Blog\n\n${posts.map((p) => `## ${p.title}\n\n${p.md.trim()}\n`).join("\n")}`);
put("blog/feed.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Code Olympiad 2081 blog</title><link>${SITE.url}/blog/</link><atom:link href="${SITE.url}/blog/feed.xml" rel="self" type="application/rss+xml"/><description>C, Java, JavaScript and Python output traps, contest preparation, and how the site works.</description><language>en</language>${posts.map((p) => `<item><title>${esc(p.title)}</title><link>${SITE.url}${p.path}</link><guid>${SITE.url}${p.path}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${esc(p.desc)}</description></item>`).join("")}</channel></rss>\n`);

// app install
const shot = (src, sizes, form, label) => ({ src, sizes, type: "image/webp", form_factor: form, label });
put("manifest.webmanifest", JSON.stringify({ id: "/", name: "Code Olympiad 2081", short_name: "Olympiad", description: "Contest questions and a C compiler that work offline.", start_url: "/?app", scope: "/", display: "standalone", display_override: ["window-controls-overlay", "standalone"].slice(1), orientation: "any", background_color: "#0b0b5c", theme_color: "#0b0b5c", lang: "en", categories: ["education", "developer"], icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }, { src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" }], shortcuts: [["Compiler", "/compiler/"], ["Today's question", "/today/"], ["Papers", "/rounds/"], ["Sit a mock paper", "/sit/"]].map(([name, url]) => ({ name, url, icons: [{ src: "/icon-192.png", sizes: "192x192" }] })), screenshots: fs.existsSync(root + "/public/s/home-wide.webp") ? [shot("/s/home-wide.webp", "1280x800", "wide", "Front page"), shot("/s/debug-wide.webp", "1280x800", "wide", "Stepping through a program"), shot("/s/home-phone.webp", "780x1688", "narrow", "Front page on a phone"), shot("/s/question-phone.webp", "780x1688", "narrow", "A question on a phone")] : undefined }));

// offline copy
const assets = Object.keys(js.metafile.outputs).map((f) => "/" + path.relative(dist, path.resolve(f)).replace(/\\/g, "/"));
const first = ["/", "/rounds/", "/compiler/", "/today/", "/progress/", "/offline/", "/help/", cssFile, ...assets, "/f/vt323.woff2", "/f/plex-400.woff2", "/f/plex-600.woff2", "/f/mono-400.woff2", "/f/mono-600.woff2", "/search.json", "/samples.json", "/icon.svg", "/icon-192.png", "/manifest.webmanifest", "/c/lab.c", "/d/lab.png", "/c/floppy.c", "/d/floppy.png", ...["arrow", "hand", "beam"].map((c) => `/cur/${c}.svg`)];
const rest = [...pages.map((p) => p.path).filter((p) => p !== "/404.html"), ...["samples", "drawings"].flatMap((d) => fs.readdirSync(`${root}/src/${d}`).map((f) => "/c/" + f)), ...fs.readdirSync(dist + "/d").map((f) => "/d/" + f), ...fs.readdirSync(dist + "/i").filter((f) => !/^(first|second|third)/.test(f)).map((f) => "/i/" + f)].filter((u) => !first.includes(u));
for (const u of [...first, ...rest]) if (!fs.existsSync(dist + (u.endsWith("/") ? u + "index.html" : u))) throw new Error("offline list names a missing file: " + u);
const body = fs.readFileSync(root + "/src/client/sw.js", "utf8");
const v = hash(first.map((u) => fs.readFileSync(dist + (u.endsWith("/") ? u + "index.html" : u))).reduce((a, b) => a + hash(b), body));
put("sw.js", (await esbuild.transform(body.replace("__V__", v).replace("__CORE__", JSON.stringify(first)).replace("__ALL__", JSON.stringify(rest)), { minify: true })).code);

// hosting rules
const sha = (s) => `'sha256-${crypto.createHash("sha256").update(s).digest("base64")}'`;
const csp = `default-src 'self'; script-src 'self' ${sha(boot)} ${sha(RULES)} 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://api.web3forms.com; media-src 'self'; frame-src 'self' data: blob:; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'`;
put("_headers", `/*\n  Content-Security-Policy: ${csp}\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  Cross-Origin-Opener-Policy: same-origin\n/a/*\n  Cache-Control: public, max-age=31536000, immutable\n/f/*\n  Cache-Control: public, max-age=31536000, immutable\n/sw.js\n  Cache-Control: no-cache\n/c/*\n  Content-Type: text/plain; charset=utf-8\n`);
const CASE = { finalcore: "FinalCore", groupacore: "groupACore", groupbcore: "groupBCore", groupadesign: "groupAdesign", groupaoutput: "groupAoutput", groupbdesign: "groupBdesign", groupboutput: "groupBoutput", groupbwritten: "groupBwritten", register: "Register" };
const red = [];
for (const [from, to] of Object.entries(MOVED)) { const last = from.split("/").pop(), alt = CASE[last] ? from.replace(last, CASE[last]) : null; for (const f of [from, alt].filter(Boolean)) red.push(`${f} ${to} 301!`, `${f}.html ${to} 301!`); }
put("_redirects", [...red, "/assets/demo-html-css/* /rounds/design/ 301", "/assets/Demo-html-css/* /rounds/design/ 301", "/assets/html/* /rounds/ 301", "/index.html / 301", "/privacy.html /privacy/ 301"].join("\n") + "\n");
for (const f of ["googlee96642ac7e0a4cdd.html", "ads.txt"]) fs.copyFileSync(`${root}/${f}`, `${dist}/${f}`);

const size = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((a, f) => a + (f.isDirectory() ? size(path.join(d, f.name)) : fs.statSync(path.join(d, f.name)).size), 0);
console.log(`${pages.length} pages, ${posts.length} posts, ${(size(dist) / 1048576).toFixed(1)} MB, ${Math.round(performance.now() - t0)} ms. First script ${(fs.statSync(dist + app).size / 1024).toFixed(0)} KB, styles ${(css.length / 1024).toFixed(0)} KB.`);
