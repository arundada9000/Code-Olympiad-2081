import { icon } from "./icons.mjs";
import { hl, LANG } from "./hl.mjs";
import { SITE, DEV, CLUB } from "./facts.mjs";
export { icon, hl, LANG };
export const RULES = `{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/c/*"}}]},"eagerness":"moderate"}]}`;
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const strip = (h) => h.replace(/<[^>]+>/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
export const json = (o) => `<script type="application/json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
export const src = (code, lang = "c") => `<pre class="src" tabindex="0" data-lang="${lang}"><code>${hl(code.replace(/\n+$/, ""), lang)}</code></pre>`;
export const box = (code, { lang = "c", open = lang === "c" } = {}) => `<div class="runbox">${src(code, lang)}<div class="row">${open ? '<button type="button" class="btn sm" data-do="code">Run this</button>' : ""}<button type="button" class="btn sm line" data-do="copy">Copy</button></div></div>`;
export const win = (title, body, { n = "", cls = "", tag = "section", id = "" } = {}) => `<${tag} class="win ${cls}"${id ? ` id="${id}"` : ""}><${/^<h/.test(body) ? "span" : "h2"} class="wt">${title}</${/^<h/.test(body) ? "span" : "h2"}>${n !== "" ? `<span class="wn" aria-hidden="true">${n}</span>` : ""}${body}</${tag}>`;
export const fold = (t, b, open = false) => `<details class="fold"${open ? " open" : ""}><summary>${t}</summary><div>${b}</div></details>`;
export const drawing = (name, alt, { eager = false, now = true, keys = false, as = "tap" } = {}) => `<div class="drawing" data-draw="${name}"${keys ? " data-keys" : ` data-${as}`}><img src="/d/${name}.png" width="640" height="480" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} style="width:100%;height:auto;display:block;image-rendering:pixelated">${now ? `<div class="now" aria-hidden="true"><b>  1</b>${name}.c</div>` : ""}</div>`;
/** A page heading with a program drawing something about that page beside it. */
export const top = (name, alt, text) => `<div class="top"><div>${text}</div><div class="win art"><span class="wt">${name.toUpperCase()}.C</span>${drawing(name, alt, { eager: true })}</div></div>`;
export const person = { "@type": "Person", "@id": SITE.url + "/developer/#arun", name: DEV.name, alternateName: DEV.handle, url: DEV.site, jobTitle: "Frontend developer and UI/UX designer", sameAs: DEV.links.map((l) => l[1]) };
export const org = { "@type": "Organization", "@id": SITE.url + "/#club", name: CLUB.name, logo: SITE.url + "/icon-512.png", image: SITE.url + "/icon-512.png", email: CLUB.email, sameAs: [CLUB.facebook], parentOrganization: { "@type": "CollegeOrUniversity", name: "Bhairahawa Multiple Campus", url: CLUB.campus } };

const NAV = [["/rounds/", "Papers"], ["/compiler/", "Compiler"], ["/sit/", "Sit"], ["/today/", "Today"], ["/event/", "Event"], ["/blog/", "Blog"], ["/help/", "Help"]];
export function layout(p, A) {
  const url = SITE.url + p.path, here = (h) => (p.path === h || (h !== "/" && p.path.startsWith(h)) ? ' aria-current="page"' : "");
  const title = p.path === "/" || (p.title.length > 54 && !p.title.includes(SITE.name)) ? p.title : `${p.title} | ${SITE.name}`, og = `${SITE.url}/og/${p.og || "home"}.png`;
  const crumbs = p.crumbs ? [["/", "C:"], ...p.crumbs] : null;
  const ld = [...(p.ld || [])];
  if (crumbs) ld.push({ "@type": "BreadcrumbList", itemListElement: [...crumbs.map(([h, t], i) => ({ "@type": "ListItem", position: i + 1, name: i ? t : "Home", item: SITE.url + h })), { "@type": "ListItem", position: crumbs.length + 1, name: p.h || p.title }] });
  return `<!doctype html>
<html lang="en" data-theme="turbo">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(p.desc)}">
${p.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta name="theme-color" content="#0b0b5c">
<script>${A.boot}</script>
<link rel="preload" href="/f/vt323.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/f/plex-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${A.css}">
<script type="module" src="${A.js}"></script>
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="alternate" type="application/rss+xml" title="Code Olympiad 2081 blog" href="/blog/feed.xml">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Olympiad"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="google-adsense-account" content="ca-pub-1708134460872611">
<meta name="author" content="${DEV.name}"><meta name="creator" content="${DEV.name} (${DEV.handle})">
<meta property="og:type" content="${p.article ? "article" : "website"}"><meta property="og:site_name" content="${SITE.name}"><meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(p.title)}"><meta property="og:locale" content="en_NP">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:creator" content="@${DEV.handle}"><meta name="twitter:image" content="${og}">
${p.article ? `<meta property="article:published_time" content="${p.article.date}"><meta property="article:author" content="${SITE.url}/developer/">` : ""}
${ld.length ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": ld }).replace(/</g, "\\u003c")}</script>` : ""}
<script type="speculationrules">${RULES}</script>
</head>
<body>
<a class="skip" href="#main">Skip to the page</a>
<header class="bar"><a class="brand" href="/"><img src="/logo.webp" width="36" height="36" alt="BMC IT Club">Code Olympiad 2081</a><nav aria-label="Main">${NAV.map(([h, t]) => `<a href="${h}"${here(h)}>${t}</a>`).join("")}</nav><div class="end"><button type="button" data-do="find" aria-label="Search">${icon("find")}</button><button type="button" data-do="sound" aria-label="Sound">${icon("sound")}</button><button type="button" data-do="menu" aria-label="Menu">${icon("menu")}</button></div></header>
<main class="page" id="main" tabindex="-1" style="outline:0">
${crumbs ? `<nav class="crumbs" aria-label="Breadcrumb">${crumbs.map(([h, t]) => `<a href="${h}">${esc(t)}</a>\\`).join("")}<span aria-current="page">${esc(p.h || p.title)}</span></nav>` : ""}${p.body}
</main>
<footer class="foot"><div><div class="fg"><div><img class="flogo" src="/icon-192.png" width="84" height="84" loading="lazy" alt="BMC IT Club, established 2080"><h2>Code Olympiad 2081</h2><p>The questions from a contest held at Bhairahawa Multiple Campus on 3 Magh 2081, with a C compiler to solve them in.</p><div class="row"><button type="button" class="btn sm" data-do="install">Install</button><button type="button" class="btn sm line" data-do="feedback">Feedback</button></div></div>
<div><h2>Papers</h2><ul><li><a href="/rounds/?round=core">Core programming</a></li><li><a href="/rounds/?round=output">Output prediction</a></li><li><a href="/rounds/?round=written">Written</a></li><li><a href="/rounds/design/">Design</a></li><li><a href="/warm-up/">Warm-up</a></li></ul></div>
<div><h2>Site</h2><ul><li><a href="/progress/">Your progress</a></li><li><a href="/event/">The event</a></li><li><a href="/team/">The team</a></li><li><a href="/changelog/">What changed</a></li><li><a href="/privacy/">Privacy</a></li><li><a href="/terms/">Terms and credits</a></li></ul></div>
<div><h2>Made by</h2><p><a href="/developer/">Arun Neupane</a>, frontend developer and UI/UX designer, for ${CLUB.name}.</p><ul><li><a href="${DEV.site}">arundada9000.vercel.app</a></li><li><a href="https://github.com/${DEV.handle}">GitHub: ${DEV.handle}</a></li><li><a href="mailto:${DEV.email}">${DEV.email}</a></li></ul></div></div>
<div class="end"><span>${CLUB.name}, Bhairahawa Multiple Campus</span><span>Built by <a href="/developer/">Arun Neupane</a></span><a href="${SITE.repo}">Source code</a></div></div></footer>
<button type="button" class="ret" tabindex="-1" aria-label="Back to the top">return 0;</button>
<nav class="fkeys" aria-label="Quick keys"><a href="/"${p.path === "/" ? ' aria-current="page"' : ""} class="mob">${icon("home")}Home</a><a href="/rounds/"${here("/rounds/")} class="mob">${icon("rounds")}Papers</a><button type="button" class="dk" data-do="keys"><b>F1</b>Keys</button><button type="button" class="dk" data-do="find"><b>F3</b>Search</button><a class="mid" href="/compiler/"${here("/compiler/")}><b>F9</b>${icon("run")}Run</a><a href="/today/"${here("/today/")} class="mob">${icon("today")}Today</a><button type="button" data-do="menu"><b>F10</b>${icon("menu")}Menu</button><button type="button" class="dk" data-do="theme"><b>T</b>Theme</button><span class="where" aria-hidden="true"></span></nav>
</body>
</html>
`;
}
