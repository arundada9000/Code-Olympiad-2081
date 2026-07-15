// Some words do something when you print them. They have been here since the first week of the 2025 site.
import { el, $ } from "./ui.js";
import { quiet } from "./sound.js";

const scene = (name, song, lines) => { const audio = song && playSong(song); import("./scenes.js").then((m) => m.scene(name, { audio, lines })); };

let audio;
export function playSong(name) {
  stopSong(); quiet();
  audio = new Audio(`/m/${name}.m4a`);
  audio.play().catch(() => {});
  return audio;
}
export function stopSong() { if (audio) { audio.pause(); audio = null; } }

const read = (s) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
function letter() {
  $(".letter")?.remove();
  const m = el(`<div class="letter" role="note"><p><span></span></p><button type="button" aria-label="Close">×</button></div>`);
  $("span", m).textContent = read("SSBrbm93IG15IGZlZWxpbmdzIG1heSBub3QgY2hhbmdlIHlvdXIgaGVhcnQsIGFuZCBJIHJlc3BlY3QgdGhlIHNwYWNlIHlvdeKAmXZlIGRyYXduIGJldHdlZW4gdXMuIEJ1dCBJIGhvcGUgeW91IGtub3cgdGhhdCBteSBjYXJlIGZvciB5b3UgaXNuJ3QgdGllZCB0byBhbnkgZXhwZWN0YXRpb25z4oCUaXQncyBzaW1wbHkgdGhlcmUsIHF1aWV0bHkgY29uc3RhbnQsIGxpa2UgdGhlIG1vb25saWdodCB0aGF0IGRvZXNu4oCZdCBhc2sgZm9yIGFueXRoaW5nIGJ1dCBzdGlsbCBzaGluZXMgZm9yIHlvdS4g");
  $("button", m).onclick = () => { m.remove(); stopSong(); };
  document.body.append(m);
}
const go = (url, text) => { setTimeout(() => { location.href = url; }, 700); return text; };

const WHOLE = {
  facebook: () => go("https://www.facebook.com/profile.php?id=100094504922018", "Redirecting to Facebook Page"),
  github: () => go("https://github.com/arundada9000", "Redirecting to Github"),
  instagram: () => go("https://instagram.com/arundada9000", "Redirecting to Instagram"),
  whatsapp: () => "+9779811420975",
  participants: () => go("/event/#teams", "cd Participants.html"),
  volunteers: () => go("/team/", "cd volunteers.html"),
};
Object.assign(WHOLE, { fb: WHOLE.facebook, gh: WHOLE.github, ig: WHOLE.instagram, telegram: WHOLE.whatsapp });

const WORDS = [
  [new RegExp(read("cG9vamE="), "i"), () => { playSong("you-are-all-i-want"); letter(); return read("SSBsb3ZlIHlvdQ=="); }],
  [new RegExp(read("cG9vanU="), "i"), () => { playSong("you-are-all-i-want"); letter(); return read("SSBsb3ZlIHlvdSBzb29vIG11Y2g="); }],
  [/suguru|geto/i, () => { scene("geto", "shashidey"); }],
  [/yowaimo|gojo|satouru|satoru/i, () => { scene("gojo", "yowaimo"); }],
  [/yareyaredes|aizen|sosuke/i, () => { scene("aizen", "yareyaredes"); }],
  [/adolf|hitler/i, () => { playSong("speech"); }],
  [/cristiano|ronaldo|cr7|siu|goat/i, () => { scene("ronaldo", "siu"); }],
  [/honored/i, () => { scene("honored", "honored-one"); }],
  [/dainesh/i, () => { scene("dainesh", "sakhiyaan"); return "dainesh vai alag hi level ka banda tha"; }],
  [/pawan/i, () => { scene("pawan", "snowstorm", ["I freeze, but I never fold.", "Cold outside, but I'm colder.", "Zero degrees, but my vibes are 100"]); }],
];
const NAMES = { arun: "Programmer", bijay: "Ram", sagar: "Sagar Dai", aneet: "Bheja" };

/** What the old printf box did with a line of text. Returns the text to print, and whether a command ran. */
export function respond(input) {
  const whole = WHOLE[input.toLowerCase().trim()];
  if (whole) return { text: whole(), hit: true };
  let hit = false;
  for (const [re, fn] of WORDS) if (re.test(input)) { hit = true; const text = fn(); if (text) return { text, hit }; }
  if (/arun/i.test(input)) scene("arun");
  return { text: input.replace(new RegExp(Object.keys(NAMES).join("|"), "gi"), (m) => { hit = true; return NAMES[m.toLowerCase()]; }), hit };
}
/** True when a word would do something, without doing it. Used by search and by programs that print. */
export const known = (s) => !!WHOLE[s.toLowerCase().trim()] || /arun/i.test(s) || WORDS.some(([re]) => re.test(s));
/** A program printed something. Each word answers once per visit, and the program's own output is left alone. */
const heardAlready = new Set();
export function heard(out) {
  if (out.length > 400) return false;
  for (const [i, [re, fn]] of WORDS.entries()) if (!heardAlready.has(i) && re.test(out)) { heardAlready.add(i); fn(); return true; }
  return false;
}

// The word filter from the old printf box.
const SWAP = { motherfucker: "mother-lover", machikni: "great friend", shithead: "smart cookie", dipshit: "clever cookie", goddamn: "golly gee", scumbag: "bag of joy", dumbass: "bright spark", bollocks: "nonsense", jackass: "joker", asshole: "meanie", bastard: "rascal", chikni: "shiny", fucker: "funny one", faggot: "buddy", retard: "slowpoke", wanker: "goofball", bugger: "trickster", douche: "nice guy", tosser: "juggler", bitch: "friend", pussy: "kitten", whore: "hard worker", prick: "prankster", idiot: "thinker", moron: "genius", loser: "winner", gaand: "haat", raadi: "saadi", laado: "chado", randi: "queen", kukur: "loyal companion", gadha: "smart fellow", gadho: "intelligent buddy", fuck: "fudge", shit: "poop", damn: "darn", dick: "silly", cunt: "flower", crap: "junk", hell: "heck", slut: "star", twat: "muffin", arse: "rear", knob: "screw", jerk: "gentleman", suck: "rock", muji: "genius", sala: "bro", sali: "sis", keti: "lady", pig: "puppy", cow: "kitten", dog: "pal" };
// Longest words first. Short ones only count as whole words, so "hello" no longer turns into "hecko".
const swapRe = new RegExp(Object.keys(SWAP).map((w) => (w.length <= 4 ? `\\b${w}\\b` : w)).join("|"), "gi");
export const clean = (s) => s.replace(swapRe, (m) => SWAP[m.toLowerCase()]);
