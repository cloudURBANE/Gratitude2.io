// A signature sound for each power-up: a shared orchestral hit in its own key, then the thing itself.
import { kit } from './audio.js';
const R = Math.random;
// voices: detuned saws through two vowel filters, so a chord sings instead of buzzing
function choir(k, t, d, vol, notes, f1, f2, at = 0.08) {
  const { ac, out, wet } = k, g = ac.createGain(), a = ac.createBiquadFilter(), b = ac.createBiquadFilter(), m = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain(); a.type = b.type = 'bandpass'; a.frequency.value = f1; b.frequency.value = f2; a.Q.value = 3.5; b.Q.value = 5; m.gain.value = 0.7; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at); g.gain.setValueAtTime(vol, t + d * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + d); v.frequency.value = 5.3; vg.gain.value = 7;
  v.connect(vg); a.connect(g); b.connect(m); m.connect(g); g.connect(out); g.connect(wet); v.start(t); v.stop(t + d + 0.1);
  for (const f of notes) for (const c of [-8, 7]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c; vg.connect(o.detune); o.connect(a); o.connect(b); o.start(t + R() * 0.02); o.stop(t + d + 0.1); }
}
// struck metal: a few partials that do not agree
const RING = [1, 2.76, 5.4, 8.93];
function clink(k, t, f, vol, d = 0.35, mix = RING) { mix.forEach((m, i) => k.tone(t, d / (1 + i * 0.7), vol / (1 + i * 0.9), 'sine', f * m, f * m * 0.995, 0.001)); }
function brass(k, t, d, vol, notes) { const { ac, out, wet } = k, f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3200, t + 0.07); f.frequency.exponentialRampToValueAtTime(500, t + d); k.env(g, t, 0.025, vol, d); f.connect(g); g.connect(out); g.connect(wet); for (const n of notes) for (const c of [-6, 6]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.detune.value = c; o.frequency.setValueAtTime(n * 0.97, t); o.frequency.exponentialRampToValueAtTime(n, t + 0.05); o.connect(f); o.start(t); o.stop(t + d + 0.1); } }
const drum = (k, t, vol) => { k.tone(t, 0.5, vol, 'sine', 120, 34); k.hiss(t, 0.09, vol * 0.5, 'lowpass', 1800, 300); };
const SHOW = {
  ammo(k, t, v) {
    k.hiss(t, 0.05, 0.6 * v, 'bandpass', 1500, 700, 3); k.tone(t, 0.09, 0.4 * v, 'square', 190, 90); k.hiss(t + 0.11, 0.06, 0.7 * v, 'bandpass', 2300, 900, 3); k.tone(t + 0.11, 0.12, 0.35 * v, 'triangle', 150, 60);      // lid thrown open
    for (let i = 0; i < 22; i++) { const u = t + 0.16 + i * 0.05 + R() * 0.035, f = 2300 + R() * 2100; clink(k, u, f, 0.055 * v * (0.5 + R()), 0.14 + R() * 0.12, [1, 2.3, 4.1]); if (i % 3 === 0) k.hiss(u, 0.02, 0.12 * v, 'highpass', 5200, 4000, 1); }
    brass(k, t + 0.12, 0.28, 0.15 * v, [196, 247, 294]); brass(k, t + 0.4, 0.75, 0.15 * v, [262, 330, 392, 523]); drum(k, t + 0.4, 0.6 * v); k.hiss(t + 0.95, 0.05, 0.5 * v, 'bandpass', 1700, 900, 2); k.hiss(t + 1.03, 0.05, 0.55 * v, 'bandpass', 2300, 1000, 2);      // racked and ready
  },
  insta(k, t, v) {
    k.hiss(t, 0.22, 0.5 * v, 'highpass', 2600, 7600, 1.2, 0.05); clink(k, t + 0.13, 2350, 0.14 * v, 1.1, [1, 1.51, 2.42, 3.9]); k.hiss(t + 0.13, 0.22, 0.4 * v, 'highpass', 3200, 8200, 1.2, 0.04);      // two blades cross
    drum(k, t + 0.24, 0.75 * v); drum(k, t + 0.27, 0.5 * v); choir(k, t + 0.22, 2.3, 0.2 * v, [73.4, 146.8, 174.6, 220, 311.1], 640, 1080, 0.05); choir(k, t + 0.95, 1.5, 0.11 * v, [69.3, 138.6, 220, 277.2], 480, 900, 0.1); k.tone(t + 0.24, 1.9, 0.32 * v, 'sine', 55, 36);
  },
  double(k, t, v) {
    v *= 1.6;
    clink(k, t, 988, 0.2 * v, 0.12, [1, 2, 3.01]); clink(k, t + 0.085, 1319, 0.24 * v, 0.8, [1, 2, 3.01, 4.2]); [784, 988, 1175, 1568].forEach((f, i) => k.tone(t + 0.3 + i * 0.06, 0.35, 0.09 * v, 'triangle', f, f));
    for (let i = 0; i < 18; i++) { const u = t + 0.34 + i * 0.045 + R() * 0.02; clink(k, u, 1900 + i * 55 + R() * 300, 0.06 * v, 0.16, [1, 1.48, 2.6]); }                                  // coins pouring into the score
    brass(k, t + 0.3, 0.85, 0.13 * v, [392, 494, 587]); clink(k, t + 1.2, 1568, 0.16 * v, 0.7, [1, 2, 3]); k.hiss(t + 1.17, 0.05, 0.4 * v, 'bandpass', 2600, 1500, 3);      // cash drawer
  },
  nuke(k, t, v) {
    const { ac, out, wet } = k, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); drum(k, t, 0.9 * v); k.tone(t, 1.6, 0.9 * v, 'sine', 70, 22); k.hiss(t, 2.6, 0.95 * v, 'lowpass', 2600, 55, 0.7, 0.004); k.hiss(t + 0.02, 0.35, 0.6 * v, 'bandpass', 900, 160, 0.6); k.hiss(t + 0.35, 2.4, 0.5 * v, 'lowpass', 420, 60, 1, 0.25); k.tone(t + 0.1, 2.8, 0.5 * v, 'sine', 41, 24, 0.12);      // the boom, and the ground rolling after it
    o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.4; o.frequency.setValueAtTime(250, t + 0.25); for (let i = 0; i < 3; i++) { o.frequency.exponentialRampToValueAtTime(640, t + 0.72 + i * 0.95); o.frequency.exponentialRampToValueAtTime(290, t + 1.2 + i * 0.95); } g.gain.setValueAtTime(0.0001, t + 0.25); g.gain.exponentialRampToValueAtTime(0.24 * v, t + 0.6); g.gain.setValueAtTime(0.24 * v, t + 2.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2); o.connect(f); f.connect(g); g.connect(out); g.connect(wet); o.start(t + 0.25); o.stop(t + 3.3);      // air-raid siren
    brass(k, t + 0.02, 1.2, 0.2 * v, [65.4, 98, 130.8, 155.6]);
  },
  death(k, t, v) {
    k.hiss(t, 0.06, 0.6 * v, 'bandpass', 1300, 600, 3); k.tone(t, 0.12, 0.5 * v, 'square', 120, 60); const { ac, out } = k, o = ac.createOscillator(), q = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; q.type = 'square'; f.type = 'lowpass'; f.Q.value = 4; o.frequency.setValueAtTime(38, t + 0.08); o.frequency.exponentialRampToValueAtTime(310, t + 1.05); q.frequency.setValueAtTime(76, t + 0.08); q.frequency.exponentialRampToValueAtTime(624, t + 1.05); f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(2600, t + 1.05); g.gain.setValueAtTime(0.0001, t + 0.05); g.gain.exponentialRampToValueAtTime(0.13 * v, t + 0.5); g.gain.setValueAtTime(0.13 * v, t + 1.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.75); o.connect(f); q.connect(f); f.connect(g); g.connect(out); o.start(t); q.start(t); o.stop(t + 1.8); q.stop(t + 1.8);
    let u = t + 0.1, step = 0.12; while (u < t + 1.1) { k.hiss(u, 0.018, 0.28 * v, 'bandpass', 2600, 1700, 4); u += step; step = Math.max(0.022, step * 0.87); }                  // the barrels clicking round, faster and faster
    brass(k, t + 0.55, 0.22, 0.12 * v, [98, 147, 196]); brass(k, t + 0.8, 0.22, 0.12 * v, [98, 147, 196]); brass(k, t + 1.05, 1, 0.16 * v, [116.5, 174.6, 233, 349]); drum(k, t + 1.05, 0.7 * v); drum(k, t + 0.55, 0.5 * v); drum(k, t + 0.8, 0.5 * v);
  },
};
let last = -1;
const near = d => 1 / (1 + d * d / 900);
export function sting(id, dist = 0) { const k = kit(); if (!k || k.ac.currentTime - last < 0.05) return; last = k.ac.currentTime; SHOW[id](k, last + 0.01, 0.55 + 0.45 * near(dist)); }
// the thing hits the ground; softer on the second bounce
const WEIGHT = { ammo: [520, 'square'], insta: [760, 'sine'], double: [1700, 'sine'], nuke: [210, 'triangle'], death: [330, 'square'] };
export function land(id, dist, bounce) { const k = kit(), v = near(dist * 1.6) / bounce; if (!k || v < 0.08 || bounce > 2) return; const t = k.ac.currentTime, [f, w] = WEIGHT[id]; k.tone(t, 0.16, 0.45 * v, 'sine', 110, 45); k.hiss(t, 0.09, 0.4 * v, 'lowpass', 900, 200); k.tone(t, 0.08, 0.09 * v, w, f, f * 0.7); clink(k, t + 0.004, f * 1.7, 0.12 * v, id === 'double' ? 0.7 : 0.3); if (bounce === 1) { k.tone(t + 0.05, 0.5, 0.09 * v, 'sine', 880, 1320); k.tone(t + 0.12, 0.6, 0.08 * v, 'sine', 1320, 1760); } }
