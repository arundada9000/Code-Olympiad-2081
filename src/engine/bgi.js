import { raster as font } from "./font.js";
// graphics.h in software: a 16-colour framebuffer with Borland-style primitives.
export const EGA = [
  [0, 0, 0], [0, 0, 170], [0, 170, 0], [0, 170, 170], [170, 0, 0], [170, 0, 170], [170, 85, 0], [170, 170, 170],
  [85, 85, 85], [85, 85, 255], [85, 255, 85], [85, 255, 255], [255, 85, 85], [255, 85, 255], [255, 255, 85], [255, 255, 255],
];
const PATTERN = [
  [0, 0, 0, 0, 0, 0, 0, 0], [255, 255, 255, 255, 255, 255, 255, 255], [255, 255, 0, 0, 255, 255, 0, 0], [1, 2, 4, 8, 16, 32, 64, 128],
  [224, 193, 131, 7, 14, 28, 56, 112], [240, 120, 60, 30, 15, 135, 195, 225], [165, 210, 105, 180, 90, 45, 150, 75], [255, 136, 136, 136, 255, 136, 136, 136],
  [129, 66, 36, 24, 24, 36, 66, 129], [204, 51, 204, 51, 204, 51, 204, 51], [128, 0, 8, 0, 128, 0, 8, 0], [136, 0, 34, 0, 136, 0, 34, 0],
];
const DASH = [0xffff, 0x3333, 0x3f1f, 0xf8f8];

export class Screen {
  constructor(w = 640, h = 480) {
    this.resize(w, h);
  }
  resize(w, h) {
    this.w = Math.max(16, Math.min(1024, w | 0));
    this.h = Math.max(16, Math.min(768, h | 0));
    this.pages = [new Uint8Array(this.w * this.h), null];
    this.px = this.pages[0];
    this.shown = 0;
    this.color = 15; this.bk = 0; this.fill = 1; this.fillColor = 15; this.x = 0; this.y = 0;
    this.thick = 1; this.dash = 0xffff; this.tsize = 1; this.tdir = 0; this.hj = 0; this.vj = 2;
    this.dirty = true;
  }
  page(n) { const k = n & 1; return (this.pages[k] ||= new Uint8Array(this.w * this.h)); }
  clear() { this.px.fill(0); this.x = this.y = 0; this.dirty = true; }
  put(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) { this.px[y * this.w + x] = c; this.dirty = true; } }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.px[(y | 0) * this.w + (x | 0)] : 0; }
  dot(x, y, c) { if (this.thick > 1) { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) this.put(x + i, y + j, c); } else this.put(x, y, c); }
  line(x0, y0, x1, y1, c = this.color, solid = false) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    if (Math.max(Math.abs(x0), Math.abs(x1), Math.abs(y0), Math.abs(y1)) > 20000) return;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy, k = 0;
    for (;;) {
      if (solid || (this.dash >> (15 - (k++ & 15))) & 1) this.dot(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  }
  hspan(x0, x1, y, c = this.fillColor) {
    if (y < 0 || y >= this.h) return;
    x0 = Math.max(0, Math.round(x0)); x1 = Math.min(this.w - 1, Math.round(x1));
    const row = PATTERN[this.fill][y & 7], base = y * this.w;
    for (let x = x0; x <= x1; x++) this.px[base + x] = (row >> (7 - (x & 7))) & 1 ? c : this.bk0();
    this.dirty = true;
  }
  bk0() { return 0; }
  bar(l, t, r, b) { if (l > r) [l, r] = [r, l]; if (t > b) [t, b] = [b, t]; for (let y = Math.max(0, t); y <= Math.min(this.h - 1, b); y++) this.hspan(l, r, y); }
  rect(l, t, r, b) { this.line(l, t, r, t); this.line(r, t, r, b); this.line(r, b, l, b); this.line(l, b, l, t); }
  arc(cx, cy, a0, a1, rx, ry) {
    if (a1 < a0) a1 += 360;
    const full = a1 - a0 >= 360;
    const steps = Math.max(8, Math.ceil((Math.max(rx, ry) * (a1 - a0) * Math.PI) / 180));
    let px = null, py = null;
    for (let i = 0; i <= steps; i++) {
      const a = ((a0 + ((a1 - a0) * i) / steps) * Math.PI) / 180;
      const x = Math.round(cx + rx * Math.cos(a)), y = Math.round(cy - ry * Math.sin(a));
      if (x !== px || y !== py) this.dot(x, y, this.color);
      px = x; py = y;
    }
    return full;
  }
  fillEllipse(cx, cy, rx, ry, edge = true) {
    for (let y = -ry; y <= ry; y++) { const w = ry ? rx * Math.sqrt(1 - (y * y) / (ry * ry)) : rx; this.hspan(cx - w, cx + w, cy + y); }
    if (edge) this.arc(cx, cy, 0, 360, rx, ry);
  }
  pie(cx, cy, a0, a1, rx, ry) {
    if (a1 < a0) a1 += 360;
    const pts = [cx, cy], n = Math.max(6, Math.ceil((a1 - a0) / 4));
    for (let i = 0; i <= n; i++) { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; pts.push(Math.round(cx + rx * Math.cos(a)), Math.round(cy - ry * Math.sin(a))); }
    this.poly(pts, true);
  }
  poly(p, fill) {
    const n = p.length / 2;
    if (fill) {
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < n; i++) { lo = Math.min(lo, p[i * 2 + 1]); hi = Math.max(hi, p[i * 2 + 1]); }
      for (let y = Math.max(0, lo); y <= Math.min(this.h - 1, hi); y++) {
        const xs = [];
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, y0 = p[i * 2 + 1], y1 = p[j * 2 + 1];
          if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) xs.push(p[i * 2] + ((y - y0) * (p[j * 2] - p[i * 2])) / (y1 - y0));
        }
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) this.hspan(xs[i], xs[i + 1], y);
      }
    }
    for (let i = 0; i < n - (fill ? 0 : 1); i++) { const j = (i + 1) % n; this.line(p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1]); }
  }
  flood(x, y, border) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const { w, h, px } = this, seen = new Uint8Array(w * h), st = [y * w + x];
    const ok = (i) => !seen[i] && px[i] !== border;
    if (!ok(st[0])) return;
    while (st.length) {
      const i = st.pop();
      if (!ok(i)) continue;
      const yy = (i / w) | 0;
      let a = i, b = i;
      while (a > yy * w && ok(a - 1)) a--;
      while (b < yy * w + w - 1 && ok(b + 1)) b++;
      for (let k = a; k <= b; k++) { seen[k] = 1; if (yy > 0 && ok(k - w) && (k === a || !ok(k - w - 1))) st.push(k - w); if (yy < h - 1 && ok(k + w) && (k === a || !ok(k + w - 1))) st.push(k + w); }
      const row = PATTERN[this.fill][yy & 7];
      for (let k = a; k <= b; k++) px[k] = (row >> (7 - ((k - yy * w) & 7))) & 1 ? this.fillColor : 0;
    }
    this.dirty = true;
  }
  /** Text is rasterised by the host (it has the font) and stamped as pixels. */
  text(x, y, str, raster) {
    const s = Math.max(1, this.tsize), g = (raster || font)(str);
    const W = g.w * s, H = g.h * s;
    if (this.tdir) { x -= this.hj === 1 ? H >> 1 : this.hj === 2 ? H : 0; y += this.vj === 1 ? W >> 1 : this.vj === 2 ? W : 0; }
    else { x -= this.hj === 1 ? W >> 1 : this.hj === 2 ? W : 0; y -= this.vj === 1 ? H >> 1 : this.vj === 0 ? H : 0; }
    for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) if (g.bits[j * g.w + i]) for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) {
      if (this.tdir) this.put(x + j * s + b, y - i * s - a, this.color); else this.put(x + i * s + a, y + j * s + b, this.color);
    }
    return W;
  }
  setFill(p, c) { this.fill = PATTERN[p] ? p : 1; this.fillColor = c & 15; }
  setLine(style, thick) { this.dash = DASH[style] ?? 0xffff; this.thick = thick > 1 ? 3 : 1; }
  /** Writes RGBA into an ImageData buffer. */
  paint(rgba) {
    const src = this.pages[this.shown] || this.px;
    const pal = new Uint32Array(16);
    for (let i = 0; i < 16; i++) { const [r, g, b] = EGA[i === 0 ? this.bk : i]; pal[i] = (255 << 24) | (b << 16) | (g << 8) | r; }
    const out = new Uint32Array(rgba.buffer, rgba.byteOffset, src.length);
    for (let i = 0; i < src.length; i++) out[i] = pal[src[i] & 15];
    this.dirty = false;
  }
}
