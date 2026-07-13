// One square wave, like the speaker inside the case.
import { store } from "./store.js";
let ctx, osc, gain;
function wake() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return false;
  ctx = new C();
  osc = ctx.createOscillator(); gain = ctx.createGain();
  osc.type = "square"; gain.gain.value = 0;
  osc.connect(gain).connect(ctx.destination); osc.start();
  return true;
}
const TUNES = {
  tick: [[1900, 12]], open: [[520, 28], [780, 32]], close: [[780, 24], [520, 28]], ok: [[660, 70], [880, 70], [1320, 130]], bad: [[220, 110], [165, 190]],
  key: [[1200, 8]], bell: Array.from({ length: 26 }, (_, i) => [i % 2 ? 1180 : 1480, 42]), step: [[980, 9]], win: [[523, 90], [659, 90], [784, 90], [1047, 90], [784, 90], [1047, 260]],
};
export function play(name) { if (store.get("sound")) tune(TUNES[name]); }
/** Plays [[hz, ms], …]; 0 hz is a rest. Returns a function that stops it. */
export function tune(notes, vol = 0.035) {
  if (!wake()) return () => {};
  let t = ctx.currentTime + 0.005;
  osc.frequency.cancelScheduledValues(t); gain.gain.cancelScheduledValues(t);
  for (const [hz, ms] of notes) { if (hz) osc.frequency.setValueAtTime(hz, t); gain.gain.setValueAtTime(hz ? vol : 0, t); t += ms / 1000; gain.gain.setValueAtTime(0, t - 0.004); }
  gain.gain.setValueAtTime(0, t);
  return quiet;
}
/** sound(hz) and nosound() from a running program. */
export function speaker(hz) { if (!store.get("sound") || !wake()) return; const t = ctx.currentTime; gain.gain.cancelScheduledValues(t); if (hz > 20) osc.frequency.setValueAtTime(Math.min(hz, 12000), t); gain.gain.setValueAtTime(hz > 20 ? 0.035 : 0, t); }
export function quiet() { if (ctx) { gain.gain.cancelScheduledValues(0); gain.gain.setValueAtTime(0, ctx.currentTime); } }

// iOS has no vibrate(), but flipping its native switch control taps the motor.
let sw;
export function buzz(p = 8) {
  if (!store.get("haptics")) return;
  if (navigator.vibrate) { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(p); return; }
  if (!sw) { sw = document.createElement("label"); sw.hidden = true; sw.innerHTML = '<input type="checkbox" switch>'; document.body.append(sw); }
  sw.click();
}
