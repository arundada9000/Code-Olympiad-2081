// The design round: write HTML and CSS, see it beside the target, and measure how close it is.
import { $, esc, copy, save, ask, icon } from "./ui.js";
import { Editor } from "./editor.js";
import { store } from "./store.js";
import { play, buzz } from "./sound.js";
export function desk(n) {
  const o = JSON.parse($('script[type="application/json"]', n).textContent), W = 1280, H = Math.round(W * o.ratio);
  const saved = store.get("code")[o.id];
  n.innerHTML = `<div class="tools"><button type="button" class="go" data-a="measure">${icon("ok")}<span>Measure</span></button><button type="button" data-a="grid">${icon("zoom")}<span class="long">Overlay</span></button><button type="button" data-a="copy">${icon("copy")}<span class="long">Copy</span></button><button type="button" data-a="down">${icon("save")}<span class="long">Download</span></button><button type="button" class="sp" data-a="reset">${icon("reset")}<span class="long">Start again</span></button></div><div class="desk"><div class="e"></div><div><div class="look" style="aspect-ratio:${W}/${H}"><iframe title="Your page" sandbox=""></iframe><img src="${o.img}" alt="The design to copy"><div class="cut" role="slider" tabindex="0" aria-label="Compare your page with the target" aria-valuemin="0" aria-valuemax="100"></div></div><p class="muted" style="padding:10px 14px 0">Left of the line is the target, right is yours. Drag it.</p><div class="sws" style="padding:0 14px 14px">${o.colors.map((c) => `<button type="button" style="--c:${c}" data-c="${c}">${c}</button>`).join("")}</div><div class="verdict" hidden style="margin:0 14px 14px"></div></div></div>`;
  const look = $(".look", n), frame = $("iframe", n), cut = $(".cut", n), v = $(".verdict", n);
  let t;
  const show = () => { frame.srcdoc = ed.value; };
  const ed = new Editor($(".e", n), { value: saved ?? o.src, lang: "javascript", label: "HTML and CSS", onchange: (x) => { clearTimeout(t); t = setTimeout(() => { show(); store.code(o.id, x === o.src ? null : x); }, 300); } });
  show();
  new ResizeObserver(() => { frame.style.transform = `scale(${look.clientWidth / W})`; frame.style.height = H + "px"; }).observe(look);
  const set = (p) => { p = Math.max(0, Math.min(100, p)); look.style.setProperty("--cut", p + "%"); cut.setAttribute("aria-valuenow", Math.round(p)); cut.p = p; }; set(50);
  cut.addEventListener("pointerdown", (e) => { cut.setPointerCapture(e.pointerId); const r = look.getBoundingClientRect(), mv = (x) => set(((x.clientX - r.left) / r.width) * 100); cut.addEventListener("pointermove", mv); cut.addEventListener("pointerup", () => cut.removeEventListener("pointermove", mv), { once: true }); });
  cut.addEventListener("keydown", (e) => { const d = { ArrowLeft: -2, ArrowRight: 2 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); set(cut.p + d); } });
  n.addEventListener("click", async (e) => {
    const c = e.target.closest("[data-c]"), a = e.target.closest("[data-a]")?.dataset.a;
    if (c) copy(c.dataset.c, `${c.dataset.c} copied`);
    if (a === "copy") copy(ed.value);
    if (a === "down") save("index.html", ed.value, "text/html");
    if (a === "grid") { set(cut.p > 98 ? 50 : 100); $("img", look).style.opacity = cut.p > 98 ? 0.5 : 1; play("tick"); }
    if (a === "reset" && await ask({ title: "Start again?", text: "Your page will be replaced with the empty starter.", ok: "Start again", cancel: "Keep mine", danger: true })) { ed.value = o.src; }
    if (a === "measure") measure();
  });
  async function measure() {
    v.hidden = false; v.className = "verdict"; v.textContent = "Measuring…";
    try {
      const w = 160, h = Math.round(w * o.ratio), pix = (im) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d", { willReadFrequently: true }); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
      const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
      const doc = new DOMParser().parseFromString(ed.value, "text/html");
      doc.querySelectorAll("script, link, img, iframe").forEach((x) => x.remove());
      const css = [...doc.querySelectorAll("style")].map((s) => s.textContent).join("\n").replace(/\bhtml\b(?=[\s,{])/g, ".h").replace(/\bbody\b(?=[\s,{:>.])/g, ".b").replace(/100vh/g, H + "px").replace(/100vw/g, W + "px").replace(/:root/g, ".h");
      const bodyAttr = doc.body.getAttribute("style") || "", x = new XMLSerializer();
      const inner = [...doc.body.childNodes].map((c) => x.serializeToString(c)).join("");
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" class="h" style="width:${W}px;height:${H}px;overflow:hidden;background:#fff"><style>.b{margin:8px;min-height:${H - 16}px}${css.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</style><div class="b" style="${esc(bodyAttr)}">${inner}</div></div></foreignObject></svg>`;
      const [mine, want] = [pix(await load("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg))), pix(await load(o.img))];
      let off = 0; for (let i = 0; i < mine.length; i += 4) { const d = Math.abs(mine[i] - want[i]) + Math.abs(mine[i + 1] - want[i + 1]) + Math.abs(mine[i + 2] - want[i + 2]); off += Math.min(1, d / 150); }
      const p = Math.round((1 - off / (mine.length / 4)) * 100), ok = p >= 90;
      store.mark(o.id, ok); v.classList.toggle("no", !ok);
      v.innerHTML = `<b style="font:34px/1 var(--vt)">${p}% match</b><p style="margin-top:8px">${ok ? "An examiner would have to squint. Counted as done." : p > 70 ? "The big shapes are there. Check text sizes and spacing with the slider." : "Start with the background and the large blocks, then the text."} Measured by colour, so a font your device lacks costs a little.</p>`;
      play(ok ? "win" : "ok"); buzz(12);
    } catch { v.className = "verdict no"; v.textContent = "This browser can't measure the page. Use the slider to compare by eye."; }
  }
}
