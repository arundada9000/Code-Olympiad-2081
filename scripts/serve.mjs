// Serves dist/ the way the host does: clean addresses, redirects, headers, 404 page.
// node scripts/serve.mjs [port] [--watch]   --watch builds first, and again whenever a file in src/ changes
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { spawnSync } from "node:child_process";
const dist = path.resolve(import.meta.dirname, "../dist"), port = +(process.argv.slice(2).find((a) => /^\d+$/.test(a)) || process.env.PORT || 8081);
const TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".c": "text/plain; charset=utf-8", ".m4a": "audio/mp4" };
const rules = () => { const r = fs.readFileSync(dist + "/_redirects", "utf8").trim().split("\n").map((l) => l.split(" ")); return (p) => r.find(([f]) => (f.endsWith("*") ? p.startsWith(f.slice(0, -1)) : f === p)); };
const heads = () => { const out = []; let cur; for (const l of fs.readFileSync(dist + "/_headers", "utf8").split("\n")) { if (l.startsWith("/")) out.push((cur = [l.trim(), []])); else if (l.trim()) { const i = l.indexOf(":"); cur[1].push([l.slice(0, i).trim(), l.slice(i + 1).trim()]); } } return out; };
http.createServer((q, s) => {
  const u = new URL(q.url, "http://x"); let p = decodeURIComponent(u.pathname);
  const go = rules()(p); if (go) { s.writeHead(301, { Location: go[1] }); return s.end(); }
  let f = path.join(dist, p); if (!f.startsWith(dist)) { s.writeHead(400); return s.end(); }
  let code = 200;
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) { if (!p.endsWith("/")) { s.writeHead(301, { Location: p + "/" }); return s.end(); } f = path.join(f, "index.html"); }
  if (!fs.existsSync(f)) { f = dist + "/404.html"; code = 404; }
  for (const [pat, h] of heads()) if (pat.endsWith("*") ? p.startsWith(pat.slice(0, -1)) : pat === p) for (const [k, v] of h) s.setHeader(k, v);
  const type = TYPE[path.extname(f)] || "application/octet-stream"; if (!s.hasHeader("Content-Type")) s.setHeader("Content-Type", type);
  let b = fs.readFileSync(f);
  if (/text|json|xml|svg|javascript/.test(type) && /gzip/.test(q.headers["accept-encoding"] || "")) { b = zlib.gzipSync(b); s.setHeader("Content-Encoding", "gzip"); }
  s.writeHead(code); s.end(b);
}).listen(port, () => console.log(`http://localhost:${port}`));
if (process.argv.includes("--watch")) {
  const root = path.dirname(dist), build = () => spawnSync(process.execPath, [root + "/scripts/build.mjs"], { stdio: "inherit" });
  build(); let timer;
  fs.watch(root + "/src", { recursive: true }, () => { clearTimeout(timer); timer = setTimeout(build, 150); });
}
