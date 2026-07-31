// Favicon, app icons and header logo, all cut from the club's own logo file.   node scripts/make-icons.mjs
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
const root = path.resolve(import.meta.dirname, ".."), pub = root + "/public", img = root + "/archive/site-2025/assets/images";
const logo = img + "/bmc-it-club-circle-logo.png";
const at = (s) => sharp(logo).resize(s, s, { kernel: "lanczos3" }).png({ compressionLevel: 9 }).toBuffer();
const padded = async (size, inner) => sharp({ create: { width: size, height: size, channels: 4, background: "#ffffff" } }).composite([{ input: await at(inner) }]).flatten({ background: "#ffffff" }).png({ compressionLevel: 9 }).toBuffer();
for (const s of [192, 512]) fs.writeFileSync(`${pub}/icon-${s}.png`, await at(s));
fs.writeFileSync(pub + "/icon-maskable.png", await padded(512, 430));
fs.writeFileSync(pub + "/apple-touch-icon.png", await padded(180, 168));
await sharp(logo).resize(128, 128).webp({ quality: 90 }).toFile(pub + "/logo.webp");
await sharp(img + "/inside-people.png").resize(300, 300).webp({ quality: 88 }).toFile(pub + "/i/people.webp");
// favicon.ico with three sizes inside
const sizes = [16, 32, 48], pngs = await Promise.all(sizes.map(at)), h = Buffer.alloc(6 + 16 * sizes.length); h.writeUInt16LE(1, 2); h.writeUInt16LE(sizes.length, 4);
let off = h.length;
sizes.forEach((s, i) => { const o = 6 + 16 * i; h[o] = h[o + 1] = s; h.writeUInt16LE(1, o + 4); h.writeUInt16LE(32, o + 6); h.writeUInt32LE(pngs[i].length, o + 8); h.writeUInt32LE(off, o + 12); off += pngs[i].length; });
fs.writeFileSync(pub + "/favicon.ico", Buffer.concat([h, ...pngs]));
