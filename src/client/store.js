// Everything the site remembers lives in this browser, in one key.
const KEY = "co81";
const blank = () => ({ v: 1, name: "", theme: "", sound: true, haptics: true, done: {}, code: {}, days: {}, sits: [], seen: {} });
let data = blank();
try { data = { ...data, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { /* a damaged save starts fresh */ }
const subs = new Set();
export const store = {
  get: (k) => data[k],
  all: () => data,
  set(k, v) { data[k] = v; this.save(); },
  save() { try { localStorage.setItem(KEY, JSON.stringify(data)); this.full = false; } catch { this.full = true; } subs.forEach((f) => f()); },
  on(f) { subs.add(f); },
  /** Records an answer. A right answer stays right. */
  mark(id, ok) {
    const d = (data.done[id] ||= { ok: false, tries: 0 });
    d.tries++; d.at = Date.now();
    if (ok) d.ok = true;
    this.save();
    return d;
  },
  code(id, src) { if (src == null) delete data.code[id]; else data.code[id] = src; this.save(); },
  replace(next) { data = { ...blank(), ...next }; this.save(); },
  wipe() { const { theme, sound, haptics } = data; data = { ...blank(), theme, sound, haptics }; this.save(); },
};
addEventListener("storage", (e) => { if (e.key === KEY && e.newValue) { try { data = { ...blank(), ...JSON.parse(e.newValue) }; subs.forEach((f) => f()); } catch { /* ignore */ } } });
/** Contest day number in Nepal time. */
export const today = (d = Date.now()) => Math.floor((d + 345 * 60000) / 864e5);
export const roll = () => { let r = store.get("roll"); if (!r) { r = `2081-${String(1000 + (crypto.getRandomValues(new Uint16Array(1))[0] % 9000))}`; store.set("roll", r); } return r; };
