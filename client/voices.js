// What the faculty sounds like: dry bones, cleared throats, a whistle, and small angry machines. All synthesised with the helpers in audio.js.
import { live, hiss, tone, throat } from './audio.js';
const R = Math.random, SCALE = [523, 587, 698, 784, 880, 1047, 1175];
const clack = (t, v, f = 1100) => { tone(t, 0.045, 0.3 * v, 'sine', f, f * 0.86, 0.001); hiss(t, 0.018, 0.22 * v, 'bandpass', f * 2.1, f * 1.5, 3, 0.001); };
const bars = (t, v, from, n, gap, dir) => { for (let i = 0; i < n; i++) { const f = SCALE[Math.max(0, Math.min(6, from + i * dir))] * (0.99 + R() * 0.02), u = t + i * gap * (0.85 + R() * 0.3); tone(u, 0.17, 0.26 * v, 'sine', f, f * 0.995, 0.001); tone(u, 0.05, 0.1 * v, 'sine', f * 3.9, f * 3.8, 0.001); } };      // a run along the ribs: a xylophone is what they are for
const beep = (t, v, f, d = 0.06) => tone(t, d, 0.17 * v, 'square', f, f * (0.9 + R() * 0.25), 0.004);
const ahem = (t, v, low) => { const f = low ? 74 : 118 + R() * 50; throat(t, 0.13, 0.42 * v, f, f * 0.9, 29, 620); throat(t + 0.2, 0.34, 0.5 * v, f * 1.18, f * 0.72, 26, 880); };
const tweet = (t, v) => { for (const [a, d] of [[0, 0.09], [0.13, 0.3]]) { tone(t + a, d, 0.13 * v, 'sine', 2750, 2820, 0.008); tone(t + a, d, 0.1 * v, 'sine', 2930, 2870, 0.008); hiss(t + a, d, 0.07 * v, 'bandpass', 2800, 2900, 6, 0.008); } };      // two reeds a little apart beat like a pea in a whistle
const bell = (t, v) => { for (const [f, a] of [[620, 0.2], [1490, 0.12], [2510, 0.06]]) tone(t, 0.9, a * v, 'sine', f, f * 0.995); };
const grind = (t, v, d = 0.3) => { tone(t, d, 0.24 * v, 'sawtooth', 150 + R() * 60, 330, 0.03); hiss(t, d, 0.38 * v, 'bandpass', 1900, 3400, 4, 0.03); };
const SAY = {
  teacher: { idle: (t, v) => (R() < 0.45 ? ahem(t, v * 0.7) : bars(t, v * 0.6, 3 + (R() * 3 | 0), 3, 0.075, -1)), wind: (t, v) => { ahem(t, v); clack(t + 0.05, v, 900); }, die: (t, v) => { bars(t, v, 6, 5, 0.06, -1); } },
  sub: { idle: (t, v) => { for (let i = 0; i < 4; i++) clack(t + i * 0.11, v * 0.8, 950 + (i & 1) * 300); }, wind: tweet, die: (t, v) => { tone(t, 0.45, 0.13 * v, 'sine', 2800, 700); bars(t + 0.05, v, 6, 4, 0.06, -1); } },
  principal: { idle: (t, v) => ahem(t, v * 1.2, true), wind: (t, v) => { bell(t, v); bell(t + 0.17, v * 0.7); }, die: (t, v) => { ahem(t, v * 1.3, true); bell(t + 0.45, v); bars(t + 0.1, v * 1.2, 6, 7, 0.075, -1); } },
  bot: { idle: (t, v) => { for (let i = 0; i < 3; i++) beep(t + i * 0.08, v, SCALE[R() * 7 | 0] * 1.5); }, wind: (t, v) => { grind(t, v); beep(t, v, 1900, 0.05); beep(t + 0.09, v, 1900, 0.05); }, die: (t, v) => { tone(t, 0.4, 0.14 * v, 'square', 1500, 90); hiss(t, 0.14, 0.4 * v, 'bandpass', 2600, 900, 1.5); for (let i = 0; i < 3; i++) tone(t + 0.1 + i * 0.09, 0.12, 0.1 * v, 'triangle', 2100 + R() * 1500, 2000, 0.001); } },
};
let busy = 0, nextIdle = 0;
const vol = d => 1 / (1 + d * d / 260);
// At most one voice every 70 ms: a pack that dies together must not bury the guns
export function voice(kind, what, dist = 0) { const ac = live(); if (!ac || !SAY[kind]) return; const t = ac.currentTime, v = vol(dist); if (v < 0.06 || t < busy) return; busy = t + 0.07; SAY[kind][what](t, v); }
export function toss(dist) { const ac = live(); if (!ac) return; const t = ac.currentTime, v = vol(dist); hiss(t, 0.35, 0.4 * v, 'bandpass', 500, 1700, 1.2, 0.05); throat(t, 0.22, 0.4 * v, 96, 70, 27, 700); }
export function shatter(dist) { const ac = live(); if (!ac) return; const t = ac.currentTime, v = vol(dist); hiss(t, 0.3, 0.6 * v, 'lowpass', 1500, 180); tone(t, 0.1, 0.5 * v, 'triangle', 260, 80); for (let i = 0; i < 3; i++) clack(t + 0.03 + i * 0.05, v, 700 + R() * 700); }
export function pile(e, dist) { const ac = live(); if (!ac) return; const t = ac.currentTime, v = vol(dist); if (v < 0.1) return; if (e.k === 'bot') { hiss(t, 0.06, 0.3 * v, 'bandpass', 3000, 1800, 3); return; } hiss(t, 0.16, 0.22 * v, 'lowpass', 700, 200); for (let i = 0; i < 3; i++) clack(t + i * 0.045 * (0.6 + R()), v * 0.8, 700 + R() * 800); }
// Now and then someone near clears a throat, so a player hears what is behind them
export function murmur(t, enemies, eye) {
  if (t < nextIdle && t > nextIdle - 9) return; nextIdle = t + 1.1 + R() * 2; let pick = null, n = 0; for (const e of enemies.values()) if (!e.dragon && (e.x - eye.x) ** 2 + (e.z - eye.z) ** 2 < 400 && R() * ++n < 1) pick = e; if (pick) voice(pick.k, 'idle', Math.hypot(pick.x - eye.x, pick.z - eye.z));
}
