// What each interactive page does.
import { $, $$, el, esc, icon, toast, ask, save, copy, share, sheet } from "./ui.js";
import { Bench, samples, unpack } from "./bench.js";
import { compile, judge, normal } from "../engine/index.js";
import { Runner } from "./run.js";
import { store, today, roll } from "./store.js";
import { play, buzz, tune } from "./sound.js";
import { cheer, count } from "./motion.js";
import { hl, LANG } from "../site/hl.mjs";

const data = (n) => JSON.parse($('script[type="application/json"]', n).textContent);
const stamp = (ok) => `<span class="stamp ${ok ? "ok" : "bad"}">${ok ? "CORRECT" : "NOT YET"}</span>`;

// ---- a question's workbench, or the compiler page
export async function bench(n) {
  const o = data(n);
  n.replaceChildren();
  if (o.id) o.ondone = (all, first) => { if (all) { const t = $("[data-next]"); if (first && t) toast("Solved.", { act: "Next question", ms: 6000, run: () => { location.href = t.href; } }); } };
  const b = new Bench(n, o);
  if (o.full) {
    const open = async () => { if (!location.hash.startsWith("#c=")) return false; try { const src = await unpack(location.hash.slice(3)); history.replaceState(null, "", location.pathname); b.load(src, "SHARED.C"); return true; } catch { toast("That link is damaged, so the program could not be opened.", { bad: true }); return false; } };
    addEventListener("hashchange", open);
    const got = await open();
    const want = new URLSearchParams(location.search).get("open");
    if (!got && want && /^[\w/-]+\.c$/.test(want)) { try { const r = await fetch("/c/" + want); if (!r.ok) throw 0; b.load(await r.text(), want.split("/").pop().toUpperCase()); } catch { toast(`${want} could not be opened.`, { bad: true }); } history.replaceState(null, "", location.pathname); }
    for (const a of $$("[data-open]")) a.addEventListener("click", async (e) => { e.preventDefault(); b.load(await (await fetch(`/c/${a.dataset.open}`)).text(), a.dataset.open.split("/").pop().toUpperCase()); scrollTo({ top: 0 }); play("open"); b.run(); });
    $("[data-samples]")?.addEventListener("click", () => samples((s, f) => b.load(s, f)));
    addEventListener("dragover", (e) => e.preventDefault());
    addEventListener("drop", async (e) => { const f = e.dataTransfer?.files?.[0]; if (!f) return; e.preventDefault(); if (f.size > 200000) return toast("That file is too large.", { bad: true }); b.load(await f.text(), f.name.toUpperCase()); toast(`Opened ${f.name}`); });
  }
}

// ---- the front page: one line of C to change, and the terminal it runs in
const PLACES = { papers: "/rounds/", rounds: "/rounds/", compiler: "/compiler/", sit: "/sit/", today: "/today/", warmup: "/warm-up/", "warm-up": "/warm-up/", event: "/event/", team: "/team/", blog: "/blog/", progress: "/progress/", help: "/help/", arun: "/developer/", developer: "/developer/" };
const SHELL = {
  help: () => "dir         what is here\ncd papers   go somewhere\nrun         run MAIN.C again\ntype main.c show the program\ntheme green change the screen\nver, date, whoami, cls\n\nAnything else gets printed. Try a name.",
  dir: () => ["PAPERS", "COMPILER", "SIT", "TODAY", "WARM-UP", "EVENT", "TEAM", "BLOG", "PROGRESS"].map((d) => `${d.padEnd(12)}<DIR>`).join("\n") + "\nMAIN.C      79 bytes",
  ver: () => "Code Olympiad 2081, version 2\nBuilt by Arun Neupane for BMC IT Club",
  date: () => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kathmandu", dateStyle: "full", timeStyle: "short" }).format(Date.now()) + " in Nepal",
  whoami: () => `${store.get("name") || "No name given"}, roll no. ${store.get("roll") || roll()}`,
  exit: () => "You can close the tab. The papers will still be here.",
};
Object.assign(SHELL, { ls: SHELL.dir, "?": SHELL.help, time: SHELL.date });
export async function hello(n) {
  const cmds = import("./commands.js");
  const box = $("[name=text]", n), cmd = $("[name=cmd]", n), log = $(".log", n), scroll = $(".tb", n), past = []; let at = 0, run = 0;
  const end = () => { scroll.scrollTop = scroll.scrollHeight; };
  const line = (text, cls = "") => { const p = el(`<p class="${cls}"></p>`); p.textContent = text; log.append(p); while (log.children.length > 60) log.firstChild.remove(); end(); return p; };
  const echo = (text) => { const p = line(text); p.prepend(el("<b>C:\\BMC IT Club&gt;</b>")); };
  const main = async () => { // what the old page did: compile, run, print
    const { respond, clean } = await cmds, me = ++run, text = clean(box.value.trim() || "Hello from Bhairahawa");
    const p = line("Compiling...", "o"); play("key"); await new Promise((r) => setTimeout(r, 420)); if (me !== run) return p.remove();
    p.textContent = "Running..."; await new Promise((r) => setTimeout(r, 320)); if (me !== run) return p.remove();
    const r = respond(text.replace(/\\n/g, "\n")); p.textContent = r.text; end(); if (!r.hit) play("ok"); buzz();
  };
  const type = async (raw) => {
    const text = raw.trim(), low = text.toLowerCase(), [word, ...rest] = low.split(/\s+/), arg = rest.join(" ").replace(/[\\/]+/g, "");
    echo(text); if (!text) return;
    past.push(text); at = past.length;
    const { known } = await cmds, say = (s) => { play("tick"); line(s, "o"); };
    if (word === "cls" || word === "clear") { run++; log.replaceChildren(); return play("tick"); }
    if (word === "cd" && rest.length) { const to = PLACES[arg]; if (to) { say(`Opening ${arg.toUpperCase()}`); setTimeout(() => { location.href = to; }, 350); } else say("The system cannot find the path specified."); return; }
    if (word === "theme") { const b = ["turbo", "green", "paper"].includes(arg) ? arg : ""; if (b) dispatchEvent(new CustomEvent("co81-theme", { detail: b })); return say(b ? `Screen set to ${b}` : "theme turbo, theme green or theme paper"); }
    if (["run", "main", "main.c", "tcc main.c"].includes(low)) return main();
    if (word === "type" && /^main(\.c)?$/.test(arg)) return say($("pre", n).textContent.replace('""', `"${box.value}"`).replace(/printf\("/, `printf("${box.value}`));
    if (SHELL[low] && !known(text)) return say(SHELL[low]());
    if (PLACES[low] && !known(text)) return type("cd " + low);
    box.value = text.replace(/^(echo|printf)\s+/i, "").slice(0, 120); main();
  };
  $(".ed0", n).addEventListener("submit", (e) => { e.preventDefault(); echo("main"); main(); });
  $(".ps", n).addEventListener("submit", (e) => { e.preventDefault(); const v = cmd.value; cmd.value = ""; type(v); });
  cmd.addEventListener("keydown", (e) => { if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return; e.preventDefault(); at = Math.max(0, Math.min(past.length, at + (e.key === "ArrowUp" ? -1 : 1))); cmd.value = past[at] || ""; });
  scroll.addEventListener("click", (e) => { if (!String(getSelection()) && e.target !== cmd) cmd.focus({ preventScroll: true }); });
  // until somebody types, the prompt types ideas of its own
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ideas = ["help", "your name", "ronaldo", "theme green", "gojo", "cd papers", "dir"]; let k = 0, c = 0;
  const iv = setInterval(() => { if (past.length) { cmd.placeholder = ""; return clearInterval(iv); } if (document.hidden) return; const w = ideas[k]; c++; cmd.placeholder = w.slice(0, c); if (c > w.length + 14) { c = 0; k = (k + 1) % ideas.length; } }, 110);
}

// ---- question papers with filters
export function rounds(n) {
  const list = $$("li[data-g]", n), q = $("input", n), none = $(".empty", n), count = $("[data-count]", n);
  const S = Object.fromEntries(new URLSearchParams(location.search));
  q.value = S.q || "";
  const names = { a: "Group A", b: "Group B", final: "Final day" };
  const go = () => {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean), done = store.get("done"); let shown = 0;
    for (const li of list) {
      const d = li.dataset, r = done[d.id];
      const ok = (!S.round || d.r === S.round) && (!S.group || d.g === S.group) && (!S.lang || d.l === S.lang) && (!S.topic || d.t === S.topic) && (!S.state || (S.state === "done" ? r?.ok : S.state === "tried" ? r && !r.ok : !r)) && words.every((w) => d.k.includes(w));
      const back = ok && li.hidden; li.hidden = !ok; shown += ok; if (back && !li.classList.contains("wait")) { li.classList.remove("go-row"); li.style.setProperty("--d", Math.min(shown, 14) * 28 + "ms"); void li.offsetWidth; li.classList.add("go-row"); }
    }
    for (const g of $$("[data-sec]", n)) g.hidden = !$("li:not([hidden])", g);
    none.hidden = shown > 0; count.textContent = `${shown} ${shown === 1 ? "question" : "questions"}${S.group ? ` in ${names[S.group]}` : ""}`;
    for (const b of $$("[data-f]", n)) b.setAttribute("aria-pressed", (S[b.dataset.f] || "") === b.dataset.v);
    for (const s of $$("[data-only]", n)) s.hidden = s.dataset.only !== S.round && !(s.dataset.only === "output" && S.lang);
    const u = new URLSearchParams(Object.entries({ ...S, q: q.value }).filter(([, v]) => v)); history.replaceState(null, "", location.pathname + (u.size ? "?" + u : ""));
  };
  n.addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (b) { const f = b.dataset.f; S[f] = S[f] === b.dataset.v ? "" : b.dataset.v; if (f === "round") { S.lang = ""; S.topic = ""; } play("tick"); buzz(5); go(); } if (e.target.closest("[data-clear]")) { for (const k in S) S[k] = ""; q.value = ""; go(); q.focus(); } });
  $("[data-pick]", n).addEventListener("click", () => { const l = list.filter((x) => !x.hidden); const open = l.filter((x) => !store.get("done")[x.dataset.id]?.ok); const p = (open.length ? open : l)[Math.floor(Math.random() * (open.length || l.length))]; if (p) $("a", p).click(); });
  q.addEventListener("input", go); store.on(go); go();
}

// ---- output round
export function output(n) {
  const list = data(n);
  const pips = () => { const d = store.get("done"); for (const a of $$(".pips a", n)) { const r = d[a.dataset.id]; a.className = r ? (r.ok ? "y" : "x") : ""; } };
  for (const q of list) wire($(`#q${q.no}`, n), q, () => { pips(); const ids = list.map((x) => x.id), d = store.get("done"); if (ids.every((i) => d[i]?.ok) && !store.get("seen")[`o-${ids[0]}`]) { store.get("seen")[`o-${ids[0]}`] = 1; store.save(); play("win"); cheer(); toast("Whole set answered."); } });
  pips();
}
/** Turns a question card into: guess, check, explain. */
export function wire(card, q, after = () => {}) {
  const form = $("form", card), ta = $("textarea", card), box = $(".verdict", card);
  const show = (ok, gave) => {
    box.hidden = false; box.className = `verdict${ok ? "" : " no"}`;
    const want = q.out.replace(/\0/g, "");
    box.innerHTML = `${gave != null ? stamp(ok) : ""}<div class="io"${gave == null || ok ? ' style="grid-template-columns:1fr"' : ""}>${gave != null && !ok ? `<div><span>You wrote</span><pre>${esc(gave) || "(nothing)"}</pre></div>` : ""}<div><span>It prints</span><pre>${esc(want) || (q.out ? "(an invisible character)" : "(nothing at all)")}</pre></div></div><p>${q.ub ? "<b>Depends on the compiler.</b> " : ""}${esc(q.why).replace(/`([^`]+)`/g, "<code>$1</code>")}</p>${q.note ? `<p class="muted">${esc(q.note)}</p>` : ""}`;
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const gave = ta.value, flat = (s) => normal(s.replace(/\0/g, "")).replace(/\s+/g, " ");
    if (!gave.trim() && flat(q.out)) { toast("Write what you think it prints first."); return ta.focus(); }
    const ok = flat(gave) === flat(q.out) || (!flat(q.out) && /^\(?(nothing|blank|empty|no output|none|null)\)?\.?$/i.test(gave.trim()));
    if (ok && !store.get("done")[q.id]?.ok) cheer();
    store.mark(q.id, ok); show(ok, gave); play(ok ? "ok" : "bad"); buzz(ok ? 14 : [30, 40, 30]); after(ok);
  });
  $("[data-show]", card)?.addEventListener("click", () => { show(true, null); after(null); });
  ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); form.requestSubmit(); } });
  return show;
}

// ---- written round: write, then mark yourself
export function written(n) {
  for (const w of $$("[data-w]", n)) {
    const id = w.dataset.w, ta = $("textarea", w), ans = $(".answer", w);
    if (ta.value) store.code(id, ta.value); else ta.value = store.get("code")[id] || ""; ta.addEventListener("input", () => store.code(id, ta.value || null));
    $("[data-reveal]", w).addEventListener("click", (e) => { ans.hidden = !ans.hidden; e.currentTarget.textContent = ans.hidden ? "Show the worked answer" : "Hide the answer"; play("open"); });
    w.addEventListener("click", (e) => { const b = e.target.closest("[data-mk]"); if (!b) return; const on = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", on); play("tick"); buzz(6); const all = $$("[data-mk]", w); if (all.every((x) => x.getAttribute("aria-checked") === "true")) { store.mark(id, true); play("ok"); toast("Full marks, by your own pen."); } });
  }
}

// ---- today's question
export function daily(n) {
  const all = data(n), d = today(), q = all[((d * 97) % all.length + all.length) % all.length];
  const days = store.get("days"), card = $(".qcard", n);
  $("h2", card).textContent = `${LANG[q.lang]}, ${{ a: "Group A", b: "Group B", final: "Final day" }[q.group]}, question ${q.no}`;
  const pre = $("pre.src", card); pre.innerHTML = hl(q.code, q.lang); pre.dataset.lang = q.lang;
  const paint = () => {
    let run = 0; for (let i = days[d] != null ? d : d - 1; days[i] != null; i--) run++;
    $("[data-streak]", n).textContent = run ? `${run} ${run === 1 ? "day" : "days"} in a row` : "No streak yet. Today can be day one.";
    const now = new Date(Date.now() + 345 * 60000), y = now.getUTCFullYear(), m = now.getUTCMonth(), first = new Date(Date.UTC(y, m, 1)), base = Math.floor(first / 864e5), len = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    $("[data-month]", n).textContent = first.toLocaleDateString("en", { month: "long", year: "numeric", timeZone: "UTC" });
    $(".cal", n).innerHTML = ["S", "M", "T", "W", "T", "F", "S"].map((x) => `<span class="hd">${x}</span>`).join("") + "<i></i>".repeat(first.getUTCDay()) + Array.from({ length: len }, (_, i) => `<span class="${days[base + i] === 1 ? "y" : days[base + i] === 0 ? "x" : ""}${base + i === d ? " now" : ""}">${i + 1}</span>`).join("");
  };
  const show = wire(card, q, (ok) => { if (ok === null) return; if (days[d] == null) { days[d] = ok ? 1 : 0; store.save(); } paint(); });
  if (days[d] != null) show(true, null);
  paint();
  const tick = () => { const s = 86400 - Math.floor(((Date.now() / 1000) + 345 * 60) % 86400); $("[data-left]", n).textContent = `${Math.floor(s / 3600)} h ${String(Math.floor(s / 60) % 60).padStart(2, "0")} min`; }; tick(); setInterval(tick, 20000);
  $("[data-remind]", n).addEventListener("click", () => {
    const d2 = sheet({ title: "Daily reminder", left: "Cancel", right: "", html: `<p>This makes a calendar file. Your own calendar does the reminding, so it works even when the site is closed.</p><p class="glabel">Remind me at</p><div class="iseg">${["07:00", "13:00", "18:00", "21:00"].map((t, i) => `<button type="button" data-v="${t}" aria-pressed="${i === 2}">${t}</button>`).join("")}</div><button type="button" class="ibtn" data-go>Add to my calendar</button>` });
    d2.addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) $$("[data-v]", d2).forEach((x) => x.setAttribute("aria-pressed", x === b)); if (e.target.closest("[data-go]")) { const t = $('[aria-pressed="true"]', d2).dataset.v.replace(":", ""), day = new Date().toISOString().slice(0, 10).replace(/-/g, ""); save("code-olympiad.ics", ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Code Olympiad 2081//EN", "BEGIN:VEVENT", "UID:daily@codeolympiad2081", `DTSTAMP:${day}T000000Z`, `DTSTART:${day}T${t}00`, "DURATION:PT10M", "RRULE:FREQ=DAILY", "SUMMARY:Code Olympiad: today's question", `DESCRIPTION:${location.origin}/today/`, `URL:${location.origin}/today/`, "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0M", "DESCRIPTION:Today's question is up", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n"), "text/calendar"); d2.shut(); toast("Open the file to add it."); } });
  });
}

// ---- progress: a memory dump of every question
export function progress(n) {
  const all = data(n);
  const paint = () => {
    const s = store.all(), d = s.done, ok = all.filter((q) => d[q.id]?.ok).length, tried = all.filter((q) => d[q.id] && !d[q.id].ok).length;
    $("[data-name]", n).textContent = s.name || "No name given"; $("[data-roll]", n).textContent = s.roll || roll();
    $("[data-score]", n).textContent = `${ok} of ${all.length}`; $("[data-tried]", n).textContent = tried;
    const best = s.sits.length ? Math.max(...s.sits.map((x) => x.score)) : null; $("[data-best]", n).textContent = best == null ? "Not sat yet" : `${best} out of 100`;
    $(".dump", n).innerHTML = [["core", "Core programming"], ["output", "Output prediction"], ["written", "Written"], ["design", "Design"]].map(([r, t]) => { const l = all.filter((q) => q.r === r); let h = `<h3>${t}</h3>`; for (let i = 0; i < l.length; i += 8) h += `<div><b>${(i * 16 + { core: 0x1000, output: 0x2000, written: 0x3000, design: 0x4000 }[r]).toString(16).toUpperCase()}</b>${l.slice(i, i + 8).map((q) => { const x = d[q.id]; return `<a href="${q.u}" class="${x ? (x.ok ? "y" : "x") : ""}" title="${esc(q.t)}" aria-label="${esc(q.t)}, ${x ? (x.ok ? "done" : "tried") : "not tried"}">${x ? (x.ok ? "FF" : "0E") : "00"}</a>`; }).join("")}</div>`; return h; }).join("");
    $("[data-nothing]", n).hidden = ok + tried > 0;
    $("[data-sits]", n).innerHTML = s.sits.length ? `<table><thead><tr><th>Date</th><th>Paper</th><th>Marks</th></tr></thead><tbody>${s.sits.slice(-8).reverse().map((x) => `<tr><td>${new Date(x.at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</td><td>${esc(x.paper)}</td><td>${x.score}</td></tr>`).join("")}</tbody></table>` : '<p class="muted">No mock contest yet. <a href="/sit/">Sit one</a> and the marksheet is filed here.</p>';
  };
  paint(); store.on(paint);
  n.addEventListener("click", async (e) => {
    const k = e.target.closest("[data-k]")?.dataset.k;
    if (k === "export") { save("SCORE.DAT", JSON.stringify({ ...store.all(), app: "co81" }), "application/json"); toast("Saved as SCORE.DAT"); }
    if (k === "import") $("input[type=file]", n).click();
    if (k === "wipe" && await ask({ title: "Erase everything?", text: "Answers, code, streak and marksheets on this device will be deleted. This can't be undone.", ok: "Erase", cancel: "Keep", danger: true })) { store.wipe(); toast("Erased."); }
  });
  $("input[type=file]", n).addEventListener("change", async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { const j = JSON.parse(await f.text()); if (j.app !== "co81" || typeof j.done !== "object") throw 0; if (await ask({ title: "Load this file?", text: `It holds ${Object.values(j.done).filter((x) => x.ok).length} solved questions and replaces what is on this device.`, ok: "Load", cancel: "Cancel" })) { delete j.app; store.replace(j); play("ok"); toast("Loaded."); } } catch { toast("That isn't a SCORE.DAT file from this site.", { bad: true }); } });
}

// ---- mock contest
export function sit(n) {
  const all = data(n), start = $("[data-setup]", n), hall = $("[data-hall]", n), after = $("[data-result]", n);
  let pick = { mins: 20, lang: store.get("lang") || "c", group: "mix" };
  const press = () => $$("[data-f]", start).forEach((b) => b.setAttribute("aria-pressed", String(pick[b.dataset.f]) === b.dataset.v));
  press();
  start.addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (b) { pick[b.dataset.f] = b.dataset.f === "mins" ? +b.dataset.v : b.dataset.v; press(); play("tick"); } if (e.target.closest("[data-begin]")) begin(); });
  const live = store.get("live"); // refreshing does not stop the clock
  if (live && live.end > Date.now()) { pick = live.pick; open(live); } else if (live) { store.set("live", null); }
  function begin() {
    const g = pick.group, rnd = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const from = (l) => rnd(l.filter((q) => g === "mix" || q.group === g));
    const nc = pick.mins >= 60 ? 3 : pick.mins >= 40 ? 2 : 1, no = pick.mins >= 60 ? 8 : pick.mins >= 40 ? 6 : 5;
    const core = from(all.core).slice(0, nc).sort((a, b) => a.level - b.level), out = from(all.output.filter((q) => q.lang === pick.lang)).slice(0, no), wr = from(all.written).slice(0, pick.mins >= 40 ? 2 : 1);
    const s = { pick, end: Date.now() + pick.mins * 60000, core: core.map((q) => q.id), out: out.map((q) => q.id), wr: wr.map((q) => q.id), ans: {} };
    store.set("live", s); open(s); scrollTo({ top: 0 }); tune(Array.from({ length: 30 }, (_, i) => [i % 2 ? 1180 : 1480, 42]));
  }
  function open(s) {
    const core = s.core.map((i) => all.core.find((q) => q.id === i)), out = s.out.map((i) => all.output.find((q) => q.id === i)), wr = s.wr.map((i) => all.written.find((q) => q.id === i));
    start.hidden = true; after.hidden = true; hall.hidden = false;
    hall.innerHTML = `<div class="sitbar"><span class="clock" role="timer" aria-live="off">--:--</span><span class="pips">${[...core, ...out, ...wr].map((q, i) => `<a href="#s${i}">${i + 1}</a>`).join("")}</span><button type="button" class="btn sm" data-hand style="margin-left:auto">Hand in</button></div>
${core.map((q, i) => `<section class="qcard" id="s${i}"><p class="muted">Core programming, 20 marks. Any function names you like, output only.</p><h2>${i + 1}. ${esc(q.t)}</h2><div class="prose">${q.html}</div><div data-b="${q.id}"></div></section>`).join("")}
${out.map((q, i) => `<section class="qcard" id="s${core.length + i}"><p class="muted">Output prediction</p><h2>${core.length + i + 1}. What does this ${LANG[q.lang]} program print?</h2><pre class="src">${hl(q.code, q.lang)}</pre><textarea class="field" data-o="${q.id}" aria-label="Your answer" spellcheck="false"></textarea></section>`).join("")}
${wr.map((q, i) => `<section class="qcard" id="s${core.length + out.length + i}"><p class="muted">Written. You mark this one yourself afterwards.</p><h2>${core.length + out.length + i + 1}. ${esc(q.t)}</h2><div class="prose"><p>${q.text}</p></div><textarea class="field" data-o="${q.id}" style="min-height:200px" aria-label="Your answer"></textarea></section>`).join("")}<div class="row" style="margin-top:40px"><button type="button" class="btn" data-hand>Hand in the paper</button></div>`;
    const B = core.map((q) => { const h = $(`[data-b="${q.id}"]`, hall); const b = new Bench(h, { src: q.src, file: q.file, sample: false, input: "" }); if (s.ans[q.id]) b.ed.value = s.ans[q.id]; b.ed.onchange = ((f) => (v) => { f(v); s.ans[q.id] = v; store.save(); })(b.ed.onchange); return b; });
    for (const t of $$("[data-o]", hall)) { t.value = s.ans[t.dataset.o] || ""; t.addEventListener("input", () => { s.ans[t.dataset.o] = t.value; store.save(); mark(); }); }
    const mark = () => { [...core, ...out, ...wr].forEach((q, i) => $$(".pips a", hall)[i].classList.toggle("y", !!(s.ans[q.id] || "").trim())); }; mark();
   
    let low = false, ended = false;
    const iv = setInterval(tick, 250); tick();
    function tick() { const left = Math.max(0, Math.ceil((s.end - Date.now()) / 1000)), c = $(".clock", hall); if (!c) return clearInterval(iv); c.textContent = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`; if (left <= 120 && !low) { low = true; c.classList.add("low"); if (left > 0) { toast("Two minutes left."); play("bad"); } } if (!left) finish(true); }
    hall.onclick = async (e) => { if (!e.target.closest("[data-hand]")) return; const blank = [...core, ...out, ...wr].filter((q) => !(s.ans[q.id] || "").trim()).length; if (await ask({ title: "Hand in the paper?", text: blank ? `${blank} ${blank === 1 ? "question is" : "questions are"} still blank.` : "Every question has an answer.", ok: "Hand in", cancel: "Keep writing" })) finish(false); };
    async function finish(time) {
      if (ended) return; ended = true; clearInterval(iv); B.forEach((b) => b.stop(true));
      tune(Array.from({ length: 50 }, (_, i) => [i % 2 ? 1180 : 1480, 42])); buzz([200, 80, 200, 80, 400]);
      $$("dialog[open]").forEach((d) => d.shut?.());
      hall.hidden = true; after.hidden = false; after.innerHTML = '<div class="win"><span class="wt">Examiner</span><p>Checking your paper…</p></div>'; scrollTo({ top: 0 });
      const rows = []; let got = 0;
      const wrote = wr.length * 10, each = (100 - core.length * 20 - wrote) / out.length;
      for (const q of core) { const src = s.ans[q.id]; let good = 0; if (src) { const c = compile(src); if (c.ok) for (const t of q.tests) { const r = await judge(src, t.in + "\n", { unit: c.unit, ms: 2000 }); if (r.ok && normal(r.out) === normal(t.out)) good++; } } const m = Math.round((good / q.tests.length) * 20); got += m; if (src) store.mark(q.id, good === q.tests.length); rows.push([q.t, `${good} of ${q.tests.length} tests`, m, 20, q.u]); }
      const flat = (x) => normal(x.replace(/\0/g, "")).replace(/\s+/g, " ");
      for (const q of out) { const a = s.ans[q.id]; const ok = !!a?.trim() && (flat(a) === flat(q.out) || (!flat(q.out) && /nothing|blank|empty|none/i.test(a))); if (a?.trim()) store.mark(q.id, ok); got += ok ? each : 0; rows.push([`${LANG[q.lang]} output`, ok ? "Correct" : a?.trim() ? `Prints ${q.out.trim().slice(0, 40) || "nothing"}` : "Left blank", ok ? each : 0, each, q.u]); }
      store.all().live = null; store.save();
      const fmt = (x) => +x.toFixed(1);
      const sheetOut = (self) => {
        const score = Math.round(got + self.reduce((a, b) => a + b, 0)), div = score >= 80 ? "Distinction" : score >= 60 ? "First division" : score >= 45 ? "Second division" : score >= 32 ? "Third division" : "Failed this time";
        store.get("sits").push({ at: Date.now(), paper: `${{ mix: "Mixed", a: "Group A", b: "Group B", final: "Final day" }[pick.group]}, ${LANG[pick.lang]}, ${pick.mins} min`, score }); store.save();
        after.innerHTML = `<div class="paper"><h2>Marksheet</h2><div class="ticket"><dl><dt>Candidate</dt><dd>${esc(store.get("name") || "No name given")}</dd><dt>Roll no.</dt><dd>${esc(roll())}</dd><dt>Result</dt><dd>${div}</dd></dl><div class="seal">MOCK<br>PAPER<br>2081</div></div><div class="tscroll" style="margin-top:20px"><table><thead><tr><th>Question</th><th>What happened</th><th>Marks</th></tr></thead><tbody>${rows.map((r) => `<tr><td><a href="${r[4]}">${esc(r[0])}</a></td><td>${esc(r[1])}</td><td class="nowrap">${fmt(r[2])} / ${fmt(r[3])}</td></tr>`).join("")}${wr.map((q, i) => `<tr><td><a href="${q.u}">${esc(q.t)}</a></td><td>Your own marking</td><td>${self[i]} / 10</td></tr>`).join("")}<tr><th>Total</th><th></th><th class="nowrap">${score} / 100</th></tr></tbody></table></div></div><div class="row" style="margin-top:26px"><button type="button" class="btn" data-again>Sit another</button><button type="button" class="btn alt" data-sh>Share the result</button><a class="btn line" href="/progress/">See all marksheets</a></div>`;
        $("[data-again]", after).onclick = () => { after.hidden = true; start.hidden = false; scrollTo({ top: 0 }); };
        $("[data-sh]", after).onclick = () => share("Code Olympiad 2081 mock paper", location.origin + "/sit/", `I scored ${score} out of 100 on a Code Olympiad 2081 mock paper.`);
        play(score >= 60 ? "win" : "ok"); if (score >= 60) cheer(); $$("td:last-child, .big, h2 + p b", after).forEach((x) => count(x, 900)); scrollTo({ top: 0 });
      };
      after.innerHTML = `${time ? "<h2>The bell has gone.</h2>" : "<h2>Paper handed in.</h2>"}<p class="lede">One thing left. Mark your written answers against the points an examiner looks for.</p>${wr.map((q, i) => `<div class="win" style="margin-top:34px"><span class="wt">${esc(q.t)}</span><div class="io"><div><span>You wrote</span><pre>${esc(s.ans[q.id] || "(left blank)")}</pre></div><div><span>Look for</span>${q.marks.map((m) => `<button type="button" role="checkbox" aria-checked="false" class="msg" data-m="${i}"><b>[ ]</b> ${esc(m)}</button>`).join("")}</div></div><details class="fold"><summary>The worked answer</summary><div class="prose">${q.html}</div></details></div>`).join("")}<div class="row" style="margin-top:30px"><button type="button" class="btn" data-fin>Show my marksheet</button></div>`;
      after.onclick = (e) => { const c = e.target.closest("[data-m]"); if (c) { const on = c.getAttribute("aria-checked") !== "true"; c.setAttribute("aria-checked", on); $("b", c).textContent = on ? "[√]" : "[ ]"; play("tick"); } if (e.target.closest("[data-fin]")) { after.onclick = null; sheetOut(wr.map((q, i) => { const l = $$(`[data-m="${i}"]`, after); return Math.round((l.filter((x) => x.getAttribute("aria-checked") === "true").length / l.length) * 10); })); } };
      if (!wr.length) sheetOut([]);
    }
  }
}

// ---- teams on the event page
export function teams(n) {
  const list = $$("li", n);
  $(".seg", n).addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; $$("button", b.parentNode).forEach((x) => x.setAttribute("aria-pressed", x === b)); list.forEach((l) => { l.hidden = b.dataset.v && l.dataset.l !== b.dataset.v; }); play("tick"); });
}
// ---- photos open full size
export function photos(n) {
  const l = $$("a[data-photo]", n);
  l.forEach((a, i) => a.addEventListener("click", (e) => { e.preventDefault(); let at = i; const d = sheet({ title: a.dataset.name, wide: true, html: '<img alt="" style="width:100%;height:auto;border-radius:14px;display:block"><p style="margin:12px 0 0"></p>' }); const go = (k) => { at = (k + l.length) % l.length; $("img", d).src = l[at].href; $("img", d).alt = $("img", l[at]).alt; $(".sh-h h2", d).textContent = l[at].dataset.name; $("p", d).textContent = l[at].dataset.cap; }; go(i); d.addEventListener("keydown", (k) => { if (k.key === "ArrowRight") go(at + 1); if (k.key === "ArrowLeft") go(at - 1); }); let x0; $("img", d).addEventListener("pointerdown", (p) => { x0 = p.clientX; }); $("img", d).addEventListener("pointerup", (p) => { if (Math.abs(p.clientX - x0) > 50) go(at + (p.clientX < x0 ? 1 : -1)); else go(at + 1); }); }));
}
export function fight(n) {
  let stop, on = false; const b = $("button", n);
  // an original riff in E minor for one square wave
  const E = [[165, 150], [0, 30], [165, 90], [196, 150], [0, 30], [165, 150], [147, 180], [0, 60], [165, 150], [0, 30], [165, 90], [220, 150], [0, 30], [247, 260], [0, 100], [165, 150], [0, 30], [165, 90], [196, 150], [0, 30], [165, 150], [131, 180], [0, 60], [123, 300], [0, 60], [147, 300], [0, 120]];
  b.addEventListener("click", () => { on = !on; if (on) { if (!store.get("sound")) store.set("sound", true); stop = tune([...E, ...E, ...E, ...E]); b.textContent = "Stop"; } else { stop?.(); b.textContent = "Play the anthem"; } });
}
export function offline() { $("[data-retry]")?.addEventListener("click", () => location.reload()); addEventListener("online", () => location.reload()); }
export { copy, Runner, el, icon };
