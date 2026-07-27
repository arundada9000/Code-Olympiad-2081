// The shell around every page.
import { $, $$, el, esc, icon, sheet, ask, toast, copy, share, localMenu, closeMenu } from "./ui.js";
import { store, roll } from "./store.js";
import { play, buzz } from "./sound.js";
import { start, way } from "./motion.js";

const root = document.documentElement, page = $(".page");
const THEMES = [["turbo", "Turbo blue"], ["green", "Green monitor"], ["paper", "Paper"]];
const TINT = { turbo: "#0b0b5c", green: "#020d05", paper: "#f7f5ea" };

addEventListener("submit", (e) => e.preventDefault()); // nothing here is ever posted by reloading

// ---- theme and sound
function theme(t) { store.set("theme", t); root.dataset.theme = t; try { localStorage.setItem("co81-theme", t); } catch { /* private window */ } $('meta[name="theme-color"]').content = TINT[t]; }
const nextTheme = () => { const i = THEMES.findIndex(([k]) => k === root.dataset.theme); const n = THEMES[(i + 1) % 3]; theme(n[0]); toast(n[1]); play("tick"); };
function soundKey() { for (const b of $$("[data-do=sound]")) { b.innerHTML = icon(store.get("sound") ? "sound" : "mute"); b.setAttribute("aria-pressed", store.get("sound")); } }
const toggleSound = () => { store.set("sound", !store.get("sound")); soundKey(); toast(store.get("sound") ? "Sound on" : "Sound off"); play("ok"); };
soundKey();

// ---- install
let offer = null;
const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); offer = e; });
addEventListener("appinstalled", () => { offer = null; toast("Installed. Find it with your other apps."); });
function install() {
  if (installed) return toast("Already installed. You are using it.");
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const steps = ios ? ["Open this page in Safari", "Tap the Share button", "Choose Add to Home Screen"] : /Android/.test(navigator.userAgent) ? ["Open your browser's menu", "Choose Install app or Add to Home screen"] : ["Look for the install icon at the right end of the address bar", "Or open the browser menu and choose Install", "In Safari on a Mac, choose File, then Add to Dock"];
  const d = sheet({ title: "Install Code Olympiad", right: "Done", html: `<div style="text-align:center;padding:8px 0 16px"><img src="/icon-192.png" width="96" height="96" alt="" style="border-radius:22px;image-rendering:pixelated"></div><p>It opens in its own window and works without internet: the compiler, every question, and your progress.</p>${offer ? '<button type="button" class="ibtn" data-go>Install</button>' : `<ol class="glist">${steps.map((s, i) => `<li><b>${i + 1}</b>${s}</li>`).join("")}</ol>`}<p style="margin-top:16px">All 200 questions can be kept on this device now, about 2 MB.</p><button type="button" class="ibtn q" data-keep>Keep everything offline</button>` });
  d.addEventListener("click", async (e) => {
    if (e.target.closest("[data-go]")) { const o = offer; offer = null; o.prompt(); await o.userChoice; d.shut(); }
    const k = e.target.closest("[data-keep]");
    if (k) { k.disabled = true; k.textContent = "Saving…"; const r = await keep((n, all) => { k.textContent = `Saving ${n} of ${all}`; }); k.textContent = r ? "Saved on this device" : "Could not save. Check your connection."; }
  });
}
async function keep(tell) {
  if (!("serviceWorker" in navigator) || !navigator.serviceWorker.controller) return false;
  return new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = (e) => { if (e.data.n) tell(e.data.n, e.data.all); else ok(e.data.ok); }; navigator.serviceWorker.controller.postMessage("keep", [c.port2]); });
}

// ---- menu sheet
function menu() {
  const s = store.all(), solved = Object.values(s.done).filter((d) => d.ok).length;
  const links = [["/", "home", "Home"], ["/rounds/", "rounds", "Question papers"], ["/compiler/", "run", "C compiler"], ["/sit/", "bell", "Sit the contest"], ["/today/", "today", "Today's question"], ["/warm-up/", "pen", "Warm-up questions"]];
  const more = [["/event/", "cup", "The event, results and syllabus"], ["/team/", "user", "The club team"], ["/blog/", "news", "Blog"], ["/help/", "help", "Help and shortcuts"], ["/developer/", "key", "The developer"]];
  const li = ([h, i, t]) => `<a href="${h}"${location.pathname === h ? ' aria-current="page"' : ""}>${icon(i)}${t}</a>`;
  const d = sheet({ title: "Menu", html: `<div class="glist"><a href="/progress/">${icon("mark")}<span>${s.name ? esc(s.name) : "Your progress"}<small>${solved ? `${solved} solved on this device` : "Nothing solved yet"}</small></span></a><button type="button" data-k="find">${icon("find")}Search</button></div><div class="glist">${links.map(li).join("")}</div><div class="glist">${more.map(li).join("")}</div>
<p class="glabel">Screen</p><div class="iseg" role="group" aria-label="Theme">${THEMES.map(([k, n]) => `<button type="button" data-th="${k}" aria-pressed="${root.dataset.theme === k}">${n}</button>`).join("")}</div>
<div class="glist"><button type="button" role="switch" data-sw="sound" aria-checked="${s.sound}">${icon("sound")}Sound<span class="sw"></span></button><button type="button" role="switch" data-sw="haptics" aria-checked="${s.haptics}">${icon("bell")}Vibration<span class="sw"></span></button><button type="button" data-k="install">${icon("save")}Install and use offline</button></div>
<div class="glist"><button type="button" data-k="feedback">${icon("pen")}Send feedback</button><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href="/changelog/">What changed</a></div><p style="text-align:center">Made by <a href="/developer/">Arun Neupane</a></p>` });
  d.addEventListener("click", (e) => {
    const th = e.target.closest("[data-th]"), sw = e.target.closest("[data-sw]"), k = e.target.closest("[data-k]");
    if (th) { theme(th.dataset.th); $$("[data-th]", d).forEach((b) => b.setAttribute("aria-pressed", b === th)); play("tick"); buzz(); }
    if (sw) { const v = !store.get(sw.dataset.sw); store.set(sw.dataset.sw, v); sw.setAttribute("aria-checked", v); soundKey(); play("tick"); buzz(12); }
    if (k) { d.shut(); setTimeout(() => ({ find, install, feedback })[k.dataset.k](), 260); }
  });
}

// ---- search
let index;
async function find(start = "") {
  const d = sheet({ title: "Search", left: "", right: "Close", html: `<input class="sfield" type="search" autofocus placeholder="A question, topic, page or command" aria-label="Search" autocomplete="off" spellcheck="false"><div class="hits" style="margin-top:14px"></div>` });
  const q = $("input", d), box = $(".hits", d); q.value = start;
  if (innerWidth <= 720) q.focus();
  const acts = [["Change the theme", "turbo green paper dark light screen", nextTheme], ["Turn sound on or off", "mute volume", toggleSound], ["Install and use offline", "app pwa download", install], ["Keyboard shortcuts", "keys help", keys], ["Send feedback", "report bug contact", feedback]];
  const cmd = await import("./commands.js");
  let at = 0, hits = [];
  const draw = () => {
    const words = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean), score = (t, more) => { let n = 0; for (const w of words) { const i = t.indexOf(w); if (i === 0) n += 6; else if (i > 0) n += t[i - 1] === " " ? 4 : 2; else if (more.includes(w)) n += 1; else return 0; } return n; };
    const a = acts.map(([t, k, f]) => ({ t, s: "Command", f, n: score(t.toLowerCase(), k) }));
    const p = (index || []).map((x) => ({ t: x.t, s: x.s, u: x.u, id: x.id, n: score(x.t.toLowerCase(), x.k.toLowerCase()) }));
    hits = words.length ? [...p, ...a].filter((x) => x.n).sort((x, y) => y.n - x.n).slice(0, 24) : [...p.filter((x) => x.s === "Page").slice(0, 7), ...a];
    const done = store.get("done");
    box.innerHTML = hits.length ? `<div class="glist">${hits.map((h, i) => `<${h.u ? `a href="${h.u}"` : 'button type="button"'} data-i="${i}" class="${i === at ? "at" : ""}"><span>${esc(h.t)}<small>${esc(h.s)}</small></span>${h.id && done[h.id]?.ok ? `<span class="v">${icon("ok")}</span>` : ""}</${h.u ? "a" : "button"}>`).join("")}</div>` : index ? `<p style="text-align:center;padding:26px 0">Nothing matches "${esc(q.value)}". Try a topic like arrays, or a language.</p>` : "<p>Loading the index…</p>";
  };
  const go = (i) => { const h = hits[i]; if (!h) return; d.shut(); if (h.u) location.href = h.u; else setTimeout(h.f, 270); };
  q.addEventListener("input", () => { at = 0; draw(); });
  q.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length; draw(); $(".at", box)?.scrollIntoView({ block: "nearest" }); play("step"); }
    if (e.key === "Enter") { e.preventDefault(); if (cmd.known(q.value)) { const v = q.value; d.shut(); setTimeout(() => { const r = cmd.respond(v); if (r.text !== v) toast(r.text); }, 270); } else go(at); }
  });
  box.addEventListener("click", (e) => { const b = e.target.closest("button[data-i]"); if (b) go(+b.dataset.i); });
  draw();
  if (!index) { try { index = await (await fetch("/search.json")).json(); } catch { index = []; } draw(); }
}
const KEYS = [["Everywhere", [["F1 or ?", "Shortcuts"], ["F3, / or Ctrl K", "Search"], ["F9", "Run the program"], ["F10 or M", "Menu"], ["T", "Change the theme"], ["S", "Sound on or off"], ["Home", "Back to the top"]]], ["Questions", [["J or →", "Next question"], ["K or ←", "Previous question"], ["Ctrl Enter", "Run or check the answer"], ["Ctrl Shift Enter", "Check against the tests"]]], ["Compiler", [["F7", "Run one line"], ["F8", "Step over a function"], ["Shift F7", "Step back"], ["F4", "Breakpoint on this line"], ["Ctrl /", "Turn lines into comments"], ["Esc, then Tab", "Leave the editor"]]], ["Mouse and touch", [["Right click or hold", "Menu for that thing"], ["Double click code", "Open it in the compiler"], ["Swipe left or right", "Next or previous question"], ["Pull a sheet down", "Close it"]]]];
function keys() { sheet({ title: "Shortcuts", html: KEYS.map(([t, l]) => `<p class="glabel">${t}</p><div class="glist">${l.map(([k, v]) => `<div><span>${v}</span><span class="v">${k}</span></div>`).join("")}</div>`).join("") + '<a class="ibtn q" href="/help/">Full help</a>' }); }

// ---- feedback
function feedback() {
  const d = sheet({ title: "Feedback", left: "Cancel", right: "Send", onright: (x) => { send(x); return false; }, html: `<form novalidate><p>Found a wrong answer, a bug, or something missing? It goes to Arun by email, through Web3Forms.</p><textarea class="sfield" name="message" required aria-label="Your message" placeholder="What happened, or what should change?"></textarea><p class="glabel" style="margin-top:16px">If you want a reply</p><div class="glist"><label><span style="width:60px">Name</span><input type="text" name="name" autocomplete="name"></label><label><span style="width:60px">Email</span><input type="email" name="email" autocomplete="email"></label></div><p>This page's address is included so the report can be traced.</p></form>` });
  const f = $("form", d); f.message.focus(); f.onsubmit = (e) => { e.preventDefault(); send(d); };
  try { f.message.value = sessionStorage.getItem("co81-draft") || ""; } catch { /* fine */ }
  f.message.oninput = () => { try { sessionStorage.setItem("co81-draft", f.message.value); } catch { /* fine */ } };
}
async function send(d) {
  const f = $("form", d), b = $("[data-r]", d), email = f.email.value.trim();
  if (f.message.value.trim().length < 4) { toast("Write a message first.", { bad: true }); play("bad"); return f.message.focus(); }
  if (email && !/^\S+@\S+\.\S+$/.test(email)) { toast("That email address looks incomplete.", { bad: true }); play("bad"); return f.email.focus(); }
  if (!navigator.onLine) return toast("You are offline. Your message is kept here for later.", { bad: true });
  b.disabled = true; b.textContent = "Sending";
  try {
    const r = await fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ access_key: "683c630a-19ea-426c-a560-3148bd42d8dd", subject: "Code Olympiad 2081 feedback", message: f.message.value, name: f.name.value || "Not given", ...(email ? { email } : {}), page: location.pathname }) });
    if (!(await r.json()).success) throw 0;
    try { sessionStorage.removeItem("co81-draft"); } catch { /* fine */ }
    d.shut(); toast("Sent. Thank you."); play("ok");
  } catch { b.disabled = false; b.textContent = "Send"; toast("It didn't send. Your message is still here, so try again.", { bad: true }); play("bad"); }
}

// ---- hall ticket: who you are, in three taps
function ticket() {
  const lang = store.get("lang") || "c", lv = store.get("level") || "a";
  const d = sheet({ title: "Hall ticket", left: "Not now", right: "Issue", onright: () => { const n = $("input", d).value.trim().slice(0, 40); store.all().name = n; roll(); store.set("seated", Date.now()); play("win"); buzz([20, 40, 20]); setTimeout(() => toast(n ? `Good luck, ${n}.` : "Ticket issued. Good luck.", { act: "See it", run: () => { location.href = "/progress/"; } }), 320); paintTicket(); }, html: `<p>It stays on this device. No account, nothing sent anywhere.</p><div class="glist"><label><span>Name</span><input type="text" value="${esc(store.get("name"))}" placeholder="Leave empty if you like" autocomplete="name" maxlength="40"></label></div><p class="glabel">Language you read best</p><div class="iseg" data-g="lang">${[["c", "C"], ["java", "Java"], ["python", "Python"], ["javascript", "JS"]].map(([k, v]) => `<button type="button" data-v="${k}" aria-pressed="${k === lang}">${v}</button>`).join("")}</div><p class="glabel">How comfortable are you with code?</p><div class="iseg" data-g="level">${[["warm", "New to it"], ["a", "Some practice"], ["final", "Ready for finals"]].map(([k, v]) => `<button type="button" data-v="${k}" aria-pressed="${k === lv}">${v}</button>`).join("")}</div>` });
  d.addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (!b) return; const g = b.closest("[data-g]"); store.set(g.dataset.g, b.dataset.v); $$("button", g).forEach((x) => x.setAttribute("aria-pressed", x === b)); play("tick"); buzz(); });
}
function paintTicket() {
  const go = { warm: ["/warm-up/", "Start with the warm-up"], a: ["/rounds/core/print-message/", "Start with Group A, question 1"], final: ["/rounds/?group=final", "Open the final day papers"] }[store.get("level") || "a"];
  for (const a of $$("[data-start]")) if (store.get("seated")) { a.href = go[0]; $("span", a).textContent = go[1]; }
  $(".nudge")?.remove();
}

// ---- right click, or press and hold
function menuFor(t, x, y) {
  const sel = String(getSelection() || "").trim(), a = t.closest("a[href]"), code = t.closest("pre.src"), ed = t.closest("[data-menu=editor]"), q = t.closest("[data-id]"), input = t.closest("input, textarea:not(.ed textarea)");
  const list = [];
  if (ed) { const b = ed.closest(".bench")?.bench, T = b?.ed.ta || $("textarea", ed); if (b) list.push(["Run", "F9", () => b.run()], ["Step", "F7", () => b.step()], ["Breakpoint here", "F4", () => b.ed.toggle(b.ed.row)], null); list.push(["Cut", "Ctrl X", () => { T.focus(); document.execCommand("cut"); }], ["Copy", "Ctrl C", () => copy(T.value.slice(T.selectionStart, T.selectionEnd) || T.value)], ["Paste", "Ctrl V", async () => { try { const s = await navigator.clipboard.readText(); T.focus(); document.execCommand("insertText", false, s); } catch { toast("The browser wants Ctrl V for that."); } }], ["Select all", "Ctrl A", () => T.select()]); }
  else if (input) { list.push(["Copy", "", () => copy(input.value)], ["Paste", "", async () => { try { const s = await navigator.clipboard.readText(); input.focus(); document.execCommand("insertText", false, s); } catch { toast("The browser wants Ctrl V for that."); } }], ["Clear", "", () => { input.value = ""; input.dispatchEvent(new Event("input", { bubbles: true })); }]); }
  else {
    if (sel) list.push(["Copy selection", "", () => copy(sel)], ["Search for it", "", () => find(sel.slice(0, 40))], null);
    if (code) { list.push(["Copy code", "", () => copy(code.textContent)]); if (code.dataset.lang === "c") list.push(["Open in compiler", "", () => openCode(code.textContent)]); list.push(null); }
    if (a) { list.push(["Open", "", () => a.click()], ["Open in new tab", "", () => window.open(a.href, "_blank", "noopener")], ["Copy link", "", () => copy(a.href, "Link copied")]); if (q) { const on = store.get("done")[q.dataset.id]?.ok; list.push([on ? "Mark as not done" : "Mark as done", "", () => { if (on) { delete store.get("done")[q.dataset.id]; store.save(); } else store.mark(q.dataset.id, true); play(on ? "close" : "ok"); }]); } list.push(null); }
    list.push(["Back", "", () => history.back()], ["Search", "F3", () => find()], ["Share page", "", () => share(document.title, location.href)], ["Change theme", "T", nextTheme], ["Top of page", "Home", () => scrollTo({ top: 0 })], ["Shortcuts", "F1", keys]);
  }
  localMenu(x, y, list);
}
async function openCode(src) { const { pack } = await import("./bench.js"); location.href = await pack(src); }
addEventListener("contextmenu", (e) => { if (e.shiftKey || e.target.closest(".local")) return; if (e.pointerType === "touch" && e.target.closest("input, textarea")) return; e.preventDefault(); menuFor(e.target, e.clientX, e.clientY); });
let hold, held = false;
if (/iP(hone|ad|od)/.test(navigator.userAgent)) {
  addEventListener("touchstart", (e) => { held = false; const t = e.target, p = e.touches[0]; if (e.touches.length > 1 || !t.closest("a[href], pre.src, [data-id]")) return; hold = setTimeout(() => { held = true; menuFor(t, p.clientX, p.clientY); }, 480); }, { passive: true });
  for (const n of ["touchmove", "touchend", "touchcancel"]) addEventListener(n, () => clearTimeout(hold), { passive: true });
  addEventListener("click", (e) => { if (held && !e.target.closest(".local")) { e.preventDefault(); e.stopPropagation(); held = false; } }, true);
}
addEventListener("dblclick", (e) => { const p = e.target.closest('pre.src[data-lang="c"]'); if (p) { getSelection().removeAllRanges(); openCode(p.textContent); } });

// ---- keyboard
let typed = "", typedAt = 0, early = false;
addEventListener("keydown", async (e) => {
  const t = e.target, field = t.closest?.("input, textarea, select, [contenteditable]"), b = $(".bench")?.bench;
  const no = () => { e.preventDefault(); };
  if ($("dialog[open]")) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { no(); return find(); }
  if (e.key === "F1") { no(); return keys(); }
  if (e.key === "F3") { no(); return find(); }
  if (e.key === "F10") { no(); return menu(); }
  if (e.key === "F9") { no(); return b ? b.run() : $("[data-bench]") ? (early = true) : (location.href = "/compiler/"); }
  if (b && e.key === "F7") { no(); return e.shiftKey ? b.back() : b.step(); }
  if (b && e.key === "F8") { no(); return b.dbg ? b.over() : b.step(); }
  if (b && e.key === "F4") { no(); return b.ed.toggle(b.ed.row); }
  if (field || e.ctrlKey || e.metaKey || e.altKey || t.closest?.(".pane, canvas, .local, [role=tab]")) return;
  const now = Date.now();
  if (e.key.length === 1) { typed = (now - typedAt < 1400 ? typed : "") + e.key.toLowerCase(); typedAt = now; if (typed.length > 3) { const c = await import("./commands.js"); if (c.known(typed)) { const was = typed; typed = ""; const r = c.respond(was); if (r.text !== was) toast(r.text); return; } } if (typed.length > 1) return; }
  const k = e.key;
  setTimeout(() => {
    if (typed.length > 1) return;
    if (k === "/") find(); else if (k === "?") keys(); else if (k === "m") menu(); else if (k === "t") nextTheme(); else if (k === "s") toggleSound();
    else if (k === "j" || k === "ArrowRight") turn(1); else if (k === "k" || k === "ArrowLeft") turn(-1);
  }, k.length === 1 && /[a-z]/.test(k) ? 260 : 0);
  if (k === "/") no();
});

// ---- next and previous question: keys or a swipe
function turn(d) { const a = $(d > 0 ? "[data-next]" : "[data-prev]"); if (a) { play("key"); way(d > 0 ? "fwd" : "back"); location.href = a.href; } }
if (page && $("[data-next], [data-prev]")) {
  let x0 = null, y0, dx = 0, tag;
  page.addEventListener("touchstart", (e) => { const p = e.touches[0]; x0 = e.touches.length === 1 && p.clientX > 26 && p.clientX < innerWidth - 26 && !e.target.closest(".ed, .pane, pre, .tabs, .syms, .tscroll, input, textarea, canvas, .look") ? p.clientX : null; y0 = p.clientY; dx = 0; }, { passive: true });
  page.addEventListener("touchmove", (e) => {
    if (x0 == null) return;
    const x = e.touches[0].clientX - x0, y = e.touches[0].clientY - y0;
    if (!dx && Math.abs(y) > Math.abs(x)) { x0 = null; return; }
    if (Math.abs(x) < 14) return;
    dx = x; const a = $(dx < 0 ? "[data-next]" : "[data-prev]");
    page.style.transition = "none"; page.style.transform = `translateX(${dx * (a ? 0.45 : 0.12)}px)`;
    if (a) { tag ||= document.body.appendChild(el('<div class="toast" style="position:fixed;top:45%;z-index:58"></div>')); tag.textContent = (dx < 0 ? "Next: " : "Back: ") + a.dataset.name; tag.style[dx < 0 ? "right" : "left"] = "12px"; tag.style[dx < 0 ? "left" : "right"] = ""; tag.style.opacity = Math.min(1, Math.abs(dx) / 110); if (Math.abs(dx) > 110 && !tag.hit) { tag.hit = true; buzz(10); } if (Math.abs(dx) < 110) tag.hit = false; }
  }, { passive: true });
  page.addEventListener("touchend", () => { page.style.transition = ""; page.style.transform = ""; if (tag) { tag.remove(); tag = null; } if (x0 != null && Math.abs(dx) > 110) turn(dx < 0 ? 1 : -1); x0 = null; });
}

// ---- small things
const ret = $(".ret");
if (ret) { let on; const f = () => { const h = root.scrollHeight - innerHeight, v = scrollY > innerHeight * 0.9; ret.style.setProperty("--read", (h > 0 ? (scrollY / h) * 100 : 0) + "%"); if (v !== on) { on = v; ret.classList.toggle("in", v); ret.tabIndex = v ? 0 : -1; } }; addEventListener("scroll", f, { passive: true }); f(); ret.onclick = () => { play("key"); buzz(); scrollTo({ top: 0, behavior: "smooth" }); page?.focus?.({ preventScroll: true }); }; }
const clock = $(".where"); if (clock) { const f = () => { clock.textContent = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kathmandu", hour: "2-digit", minute: "2-digit" }).format(Date.now()) + " in Nepal"; }; f(); setInterval(f, 15000); }
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-do]"); if (!b) return;
  const f = { menu, find: () => find(), sound: toggleSound, theme: nextTheme, install, feedback, keys, ticket, share: () => share(document.title, location.href.split("#")[0]), copy: () => copy($("pre", b.closest(".runbox, .win"))?.textContent || ""), code: () => openCode($("pre", b.closest(".runbox, .win")).textContent), replay: () => b.closest(".win, section")?.querySelector("[data-draw]")?.replay?.(), ring: () => $("[data-draw=bell]")?.ring?.(), top: () => scrollTo({ top: 0 }) }[b.dataset.do];
  if (f) { e.preventDefault(); if (!["sound", "menu", "find"].includes(b.dataset.do)) play("tick"); f(); }
});
// ticks beside questions already answered
function ticks() { const d = store.get("done"); for (const n of $$("[data-id]")) { const r = d[n.dataset.id], s = $(".st", n); n.classList.toggle("is-done", !!r?.ok); if (s) s.textContent = r?.ok ? "√" : r ? "·" : ""; } for (const m of $$("[data-of]")) { const ids = m.dataset.of.split(" "), got = ids.filter((i) => d[i]?.ok).length, w = 10, f = Math.round((got / ids.length) * w); m.textContent = "█".repeat(f) + "░".repeat(w - f); m.parentElement.title = `${got} of ${ids.length} done`; } }
ticks(); store.on(ticks); store.on(() => { if (store.full && !store.told) { store.told = true; toast("This browser's storage is full, so progress isn't being saved.", { bad: true, ms: 7000 }); } });
paintTicket();
addEventListener("offline", () => toast("You are offline. Saved pages and the compiler still work."));
addEventListener("online", () => toast("Back online."));
// a page that takes its time gets the compile dialog
document.addEventListener("click", (e) => { const a = e.target.closest("a[href]"); if (!a || a.target || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.button || a.origin !== location.origin || a.hasAttribute("download") || a.pathname === location.pathname) return; buzz(5); setTimeout(() => { if (document.visibilityState === "visible" && !$(".splash")) document.body.append(loading(a.textContent.trim().split("\n")[0].slice(0, 26) || "page")); }, 700); });
addEventListener("pageshow", () => $$(".splash").forEach((s) => s.remove()));
function loading(name) { return el(`<div class="splash" role="status"><div class="cdlg"><div><h2>Compiling</h2><dl><dt>Opening</dt><dd>${esc(name)}</dd><dt>Errors</dt><dd>0</dd></dl><p class="st"><span class="blink">Please wait</span></p></div></div></div>`); }
// the installed app opens with a short build, once per launch
if (installed && !sessionStorage.getItem("co81-up")) {
  sessionStorage.setItem("co81-up", 1);
  const s = el(`<div class="splash"><div class="cdlg"><div><h2>Code Olympiad 2081</h2><dl><dt>Questions</dt><dd data-a>0</dd><dt>Solved</dt><dd data-b>0</dd><dt>Warnings</dt><dd>0</dd></dl><p class="st">Linking</p></div></div></div>`);
  document.body.append(s);
  const solved = Object.values(store.get("done")).filter((d) => d.ok).length; let n = 0;
  const iv = setInterval(() => { n++; $("[data-a]", s).textContent = Math.round((Math.min(n, 12) / 12) * 204); $("[data-b]", s).textContent = Math.round((Math.min(n, 12) / 12) * solved); if (n === 12) $(".st", s).textContent = "Success"; if (n > 16) { clearInterval(iv); s.style.transition = "opacity .2s steps(3)"; s.style.opacity = 0; setTimeout(() => s.remove(), 220); } }, 40);
}
// first visit: offer a hall ticket, once
if (location.pathname === "/" && !store.get("seated") && !store.get("seen").nudge) setTimeout(() => {
  if ($("dialog[open]") || scrollY > innerHeight * 2) return;
  const n = el(`<aside class="nudge" aria-label="Hall ticket"><div class="paper"><h3>Want a hall ticket?</h3><p>Three taps. It remembers where you stopped and picks where to begin.</p><div class="row"><button type="button" class="btn sm" data-do="ticket">Issue one</button><button type="button" class="btn sm alt" data-x>No thanks</button></div></div></aside>`);
  document.body.append(n); const off = () => { store.get("seen").nudge = 1; store.save(); n.remove(); };
  $("[data-x]", n).onclick = off; $("[data-do]", n).addEventListener("click", off);
}, 9000);

// ---- offline copy and updates
if ("serviceWorker" in navigator && location.protocol === "https:" || ["localhost", "127.0.0.1"].includes(location.hostname) && !location.search.includes("nosw")) {
  navigator.serviceWorker?.register("/sw.js").then((r) => {
    const tell = (w) => { if (w && navigator.serviceWorker.controller) toast("A newer version is ready.", { act: "Reload", ms: 12000, run: () => { w.postMessage("go"); } }); };
    if (r.waiting) tell(r.waiting);
    r.addEventListener("updatefound", () => { const w = r.installing; w?.addEventListener("statechange", () => { if (w.state === "installed") tell(w); }); });
  }).catch(() => {});
  let once; const had = !!navigator.serviceWorker?.controller; navigator.serviceWorker?.addEventListener("controllerchange", () => { if (had && !once) { once = true; location.reload(); } });
}

start();

// ---- page parts, loaded only where they are used
const parts = []; const need = (s, f) => { const n = $$(s); if (n.length) parts.push(f(n)); };
const near = (n, f) => new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); f(); } }, { rootMargin: "300px" }).observe(n);
need("[data-draw]", (l) => l.forEach((n) => near(n, () => (window.requestIdleCallback || setTimeout)(() => import("./drawing.js").then((m) => m.mount(n))))));
need("[data-bench]", (l) => import("./pages.js").then((m) => Promise.all(l.map((n) => m.bench(n))).then(() => { if (early) $(".bench")?.bench?.run(); })));
need("[data-page]", (l) => import("./pages.js").then((m) => Promise.all(l.map((n) => m[n.dataset.page]?.(n)))));
need("[data-desk]", (l) => import("./desk.js").then((m) => l.forEach((n) => m.desk(n))));
if (/^#c=/.test(location.hash) && !$("[data-bench]")) location.href = "/compiler/" + location.hash;
document.fonts?.load("20px VT").catch(() => {});
closeMenu();
Promise.allSettled(parts).then(() => { root.dataset.ready = ""; });
