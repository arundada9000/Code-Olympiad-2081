// Sheets, alerts, messages and the local menu. Nothing here uses a browser dialog.
import { play, buzz } from "./sound.js";
import { icon } from "../site/icons.mjs";
export { icon };
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export function el(html) { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }

function shut(d) {
  if (d.closing) return;
  d.closing = true; d.classList.add("out"); play("close");
  const end = () => { if (d.open) d.close(); d.remove(); document.documentElement.classList.toggle("has-sheet", !!$("dialog.sheet[open]")); d.after?.(d.result); d.back?.isConnected && d.back.focus({ preventScroll: true }); };
  const t = setTimeout(end, 260);
  d.addEventListener("animationend", (e) => { if (e.target === d) { clearTimeout(t); end(); } }, { once: true });
}
function show(d, after) {
  d.after = after; d.back = document.activeElement;
  document.body.append(d);
  d.showModal();
  document.documentElement.classList.add("has-sheet");
  d.addEventListener("cancel", (e) => { e.preventDefault(); shut(d); });
  d.addEventListener("pointerdown", (e) => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) shut(d); } });
  play("open"); buzz(6);
}

/** sheet({title, html, left, right, wide, onclose}) returns the dialog, with .shut() */
export function sheet({ title, html, left = "", right = "Done", wide = false, onclose, onright }) {
  const d = el(`<dialog class="sheet${wide ? " wide" : ""}" aria-label="${esc(title)}"><div class="grab"></div><header class="sh-h">${left ? `<button type="button" data-l>${left}</button>` : "<span></span>"}<h2>${title}</h2>${right ? `<button type="button" data-r>${right}</button>` : ""}</header><div class="sh-b"></div></dialog>`);
  const b = $(".sh-b", d);
  if (typeof html === "string") b.innerHTML = html; else b.append(html);
  d.shut = () => shut(d);
  $("[data-r]", d)?.addEventListener("click", () => { if (onright?.(d) !== false) shut(d); });
  $("[data-l]", d)?.addEventListener("click", () => shut(d));
  // pull down to dismiss
  let y0 = null, dy = 0, t0 = 0;
  const from = (e) => innerWidth <= 720 && !e.target.closest("button, input, textarea, a") && (e.target.closest(".sh-h, .grab") || b.scrollTop <= 0);
  d.addEventListener("touchstart", (e) => { y0 = from(e) ? e.touches[0].clientY : null; dy = 0; t0 = e.timeStamp; }, { passive: true });
  d.addEventListener("touchmove", (e) => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy < 0) { y0 = null; d.style.transform = ""; return; } if (dy > 6) { if (e.cancelable) e.preventDefault(); d.style.transition = "none"; d.style.transform = `translateY(${dy}px)`; } }, { passive: false });
  d.addEventListener("touchend", (e) => {
    if (y0 == null || dy < 6) return;
    d.style.transition = "transform .25s cubic-bezier(.2,.9,.25,1)";
    if (dy > 130 || dy / (e.timeStamp - t0) > 0.6) { d.style.transform = "translateY(100%)"; d.style.animation = "none"; d.closing = true; buzz(6); setTimeout(() => { d.closing = false; d.classList.remove("sheet"); shut(d); }, 200); } else d.style.transform = "";
  });
  show(d, onclose);
  if (innerWidth > 720) d.querySelector("[autofocus]")?.focus();
  return d;
}
/** iOS alert. Resolves true for the main button. */
export const ask = ({ title, text = "", ok = "OK", cancel = "", danger = false }) => new Promise((done) => {
  const d = el(`<dialog class="sheet alert" role="alertdialog" aria-label="${esc(title)}"><div class="sh-b"><h3>${title}</h3><p>${text}</p></div><div class="acts">${cancel ? `<button type="button" data-n>${cancel}</button>` : ""}<button type="button" data-y class="${danger ? "danger" : ""}">${ok}</button></div></dialog>`);
  d.result = false;
  $("[data-y]", d).onclick = () => { d.result = true; shut(d); };
  const n = $("[data-n]", d); if (n) n.onclick = () => shut(d);
  show(d, done);
  (danger && n ? n : $("[data-y]", d)).focus();
});
let box;
export function toast(text, { bad = false, act, run, ms = 3600 } = {}) {
  box ||= document.body.appendChild(el('<div class="toasts" role="status" aria-live="polite" popover="manual"></div>'));
  try { if (box.matches(":popover-open")) box.hidePopover(); box.showPopover(); } catch { /* older browser: stays a normal layer */ }
  const t = el(`<div class="toast${bad ? " bad" : ""}"><span>${esc(text)}</span>${act ? `<button type="button">${esc(act)}</button>` : ""}</div>`);
  while (box.children.length > 1) box.firstChild.remove();
  box.append(t);
  const off = setTimeout(() => t.remove(), ms);
  if (act) $("button", t).onclick = () => { clearTimeout(off); t.remove(); run(); };
  return () => t.remove();
}
export async function copy(text, what = "Copied") {
  try { await navigator.clipboard.writeText(text); toast(what); } catch { sheet({ title: "Copy this", html: `<p>The browser blocked copying. Select the text and copy it.</p><textarea class="sfield" readonly>${esc(text)}</textarea>` }); }
}
export async function share(title, url, text) {
  if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ title, url, text }); return; } catch (e) { if (e.name === "AbortError") return; } }
  copy(url, "Link copied");
}
export function save(name, body, type = "text/plain") { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

let menu;
export function closeMenu() { menu?.remove(); menu = null; }
/** items: [label, shortcut, fn] or null for a line */
export function localMenu(x, y, items) {
  closeMenu();
  menu = el('<div class="local" role="menu"></div>');
  for (const it of items) {
    if (!it) { menu.append(el("<hr>")); continue; }
    const b = el(`<button type="button" role="menuitem"><span>${esc(it[0])}</span><span>${esc(it[1] || "")}</span></button>`);
    b.onclick = () => { closeMenu(); play("tick"); it[2](); };
    menu.append(b);
  }
  ($("dialog[open]") || document.body).append(menu);
  const r = menu.getBoundingClientRect();
  menu.style.left = Math.max(6, Math.min(x, innerWidth - r.width - 18)) + "px";
  menu.style.top = Math.max(6, Math.min(y, innerHeight - r.height - 18)) + "px";
  play("tick"); buzz(12);
  menu.addEventListener("keydown", (e) => {
    const b = $$("button", menu), i = b.indexOf(document.activeElement);
    if (e.key === "ArrowDown") b[(i + 1) % b.length].focus(); else if (e.key === "ArrowUp") b[(i - 1 + b.length) % b.length].focus(); else if (e.key === "Escape" || e.key === "Tab") closeMenu(); else return;
    e.preventDefault(); e.stopPropagation();
  });
  $("button", menu).focus({ preventScroll: true });
}
addEventListener("pointerdown", (e) => { if (menu && !menu.contains(e.target)) closeMenu(); }, true);
addEventListener("scroll", closeMenu, { passive: true, capture: true });
addEventListener("blur", closeMenu);
