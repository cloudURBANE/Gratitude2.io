// Menu music and the sounds of the interface, all synthesised: a slow night groove of taiko, bass and plucked strings, with a school bell far off.
import { bus, tone, hiss } from './audio.js';
import { opt } from './state.js';
const SCALE = [0, 1, 5, 7, 8], BEAT = 60 / 82 / 4, ROOTS = [38, 38, 34, 36], hz = n => 440 * 2 ** ((n - 69) / 12);      // D, with the flat second and sixth of a temple tune
const LINE = [[0, 7], [3, 8], [6, 10], [10, 9], [16, 8], [22, 7], [24, 5], [32, 7], [35, 8], [38, 10], [42, 12], [46, 11], [48, 10], [54, 8], [56, 7]];
let out = null, room = null, loop = null, timer = 0, next = 0, step = 0, strings = new Map(), want = false;
// A plucked string: a burst of noise going round a delay line, worked out once per pitch and then only replayed
function string(B, n) {
  let b = strings.get(n); if (b) return b; const R = B.ac.sampleRate, len = R * 1.4 | 0, N = Math.round(R / hz(n)); b = B.ac.createBuffer(1, len, R); const d = b.getChannelData(0); let lp = 0;
  for (let i = 0; i < N; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.55; d[i] = lp; } for (let i = N; i < len; i++) d[i] = (d[i - N] * 0.52 + d[i - N + (i > N ? -1 : 0)] * 0.48) * 0.9965; strings.set(n, b); return b;
}
const pluck = (B, t, n, v, pan = 0) => { const s = B.ac.createBufferSource(), g = B.ac.createGain(), p = B.ac.createStereoPanner?.(); s.buffer = string(B, n); const r = hz(n) * (Math.round(B.ac.sampleRate / hz(n)) + 0.48) / B.ac.sampleRate; s.playbackRate.setValueAtTime(r * 0.985, t); s.playbackRate.linearRampToValueAtTime(r, t + 0.07); g.gain.value = v; s.connect(g); if (p) { p.pan.value = pan; g.connect(p); p.connect(out); p.connect(room); } else { g.connect(out); g.connect(room); } s.start(t); };
const osc = (B, t, d, v, type, f0, f1, cut, atk = 0.005) => { const o = B.ac.createOscillator(), g = B.ac.createGain(), f = B.ac.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); f.type = 'lowpass'; f.frequency.value = cut; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(f); f.connect(g); g.connect(out); if (atk > 0.05) g.connect(room); o.start(t); o.stop(t + d + 0.05); };
const puff = (B, t, d, v, f0, type = 'bandpass') => { const s = B.ac.createBufferSource(), f = B.ac.createBiquadFilter(), g = B.ac.createGain(); s.buffer = B.noise; f.type = type; f.frequency.value = f0; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(out); g.connect(room); s.start(t, Math.random()); s.stop(t + d + 0.02); };
function play(B, i, t) {
  const bar = i / 16 | 0, s = i % 16, root = ROOTS[(bar >> 1) % 4], full = bar >= 4, swing = i % 2 ? BEAT * 0.14 : 0; t += swing;
  if (s === 0 || (full && s === 10) || (bar % 4 === 3 && s === 7)) { osc(B, t, 0.5, 0.75, 'sine', 118, 41, 500); puff(B, t, 0.05, 0.16, 300, 'lowpass'); }
  if (full && (s === 4 || s === 12)) { puff(B, t, 0.16, 0.2, 1700); osc(B, t, 0.12, 0.2, 'triangle', 240, 130, 900); }
  if (full && s % 2 === 0) puff(B, t, 0.03, s % 4 ? 0.05 : 0.025, 7800, 'highpass'); if (full && bar % 8 === 7 && s > 11) osc(B, t, 0.16, 0.2 + s * 0.02, 'sine', 210 - s * 7, 90, 700);
  if (s === 0 || s === 6 || (s === 11 && bar % 2)) osc(B, t, s ? 0.28 : 0.5, 0.36, 'sawtooth', hz(root + (s === 11 ? 7 : 0)), hz(root), 260);
  if (s === 0 && bar % 2 === 0) for (const n of [12, 19, 24]) osc(B, t, 5.6, 0.035, 'sawtooth', hz(root + n) * (1 + (n - 18) * 0.0004), hz(root + n), 620, 1.6);
  const at = i % 64, note = LINE.find(q => q[0] === at); if (note && (bar >> 2) % 3 !== 2) { const k = note[1]; pluck(B, t, 62 + SCALE[k % 5] + (k / 5 | 0) * 12 - 12, 0.34, -0.25); if (full && at % 16 === 0) pluck(B, t + BEAT, 50 + SCALE[k % 5], 0.2, 0.3); }
  if ((bar >> 2) % 3 === 2 && s % 4 === 2) pluck(B, t, 74 + SCALE[(bar * 3 + s) % 5], 0.15, 0.4);
  if (i % 128 === 120) for (const [f, a] of [[1, 0.05], [2.4, 0.026], [3.9, 0.012]]) osc(B, t, 3, a, 'sine', 587 * f, 586 * f, 6000);
}
function tick() { const B = bus(); if (!B || B.ac.state !== 'running' || document.hidden) return; if (next < B.ac.currentTime) next = B.ac.currentTime + 0.06; while (next < B.ac.currentTime + 0.45) { play(B, step++, next); next += BEAT; } }
export function start() { want = true; const B = bus(); if (!B || timer || !opt.sound) return; out = B.ac.createGain(); out.gain.setValueAtTime(0.0001, B.ac.currentTime); out.gain.exponentialRampToValueAtTime(0.8, B.ac.currentTime + 1.2); out.connect(B.out); room = B.ac.createGain(); room.gain.value = 0.34; const d = B.ac.createDelay(1), fb = loop = B.ac.createGain(), lp = B.ac.createBiquadFilter(); d.delayTime.value = BEAT * 3; fb.gain.value = 0.42; lp.type = 'lowpass'; lp.frequency.value = 1900; room.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(out); next = 0; step = 0; timer = setInterval(tick, 110); tick(); }
export function stop(fade = 0.9) { want = false; if (!timer) return; clearInterval(timer); timer = 0; const B = bus(), o = out, l = loop; o.gain.cancelScheduledValues(B.ac.currentTime); o.gain.setValueAtTime(Math.max(0.0001, o.gain.value), B.ac.currentTime); o.gain.exponentialRampToValueAtTime(0.0001, B.ac.currentTime + fade); strings.clear(); setTimeout(() => { o.disconnect(); l.disconnect(); }, fade * 1000 + 200); }
export const sound = on => { if (!on) { const w = want; stop(0.1); want = w; } else if (want) start(); };
const UI = {
  tap(t) { tone(t, 0.06, 0.4, 'triangle', 290, 150); hiss(t, 0.03, 0.22, 'bandpass', 2100, 1100, 2); },
  chalk(t) { for (let i = 0; i < 3; i++) hiss(t + i * 0.09, 0.07, 0.16, 'bandpass', 3400 + i * 500, 2300, 2.5, 0.015); },
  cloth(t) { hiss(t, 0.16, 0.3, 'bandpass', 700, 2600, 1.1, 0.04); },
  slash(t) { hiss(t, 0.3, 0.5, 'bandpass', 1200, 7000, 1.4, 0.03); tone(t + 0.05, 0.7, 0.09, 'sine', 3100, 2950); tone(t + 0.05, 0.5, 0.06, 'sine', 4650, 4500); },
  plank(t) { tone(t, 0.09, 0.75, 'triangle', 230, 88); hiss(t, 0.06, 0.5, 'bandpass', 1500, 600, 1.4); },
  nail(t) { tone(t, 0.05, 0.28, 'triangle', 340, 190); hiss(t, 0.03, 0.2, 'bandpass', 2400, 1300, 2); },
  smash(t) { for (let i = 0; i < 5; i++) hiss(t + i * 0.045, 0.16, 0.5, 'bandpass', 1500 - i * 190, 320, 0.9); tone(t, 0.5, 0.8, 'sine', 120, 30); },
  gate(t) { tone(t, 0.55, 0.95, 'sine', 105, 27); hiss(t, 0.4, 0.55, 'lowpass', 1300, 90); tone(t, 0.12, 0.5, 'triangle', 180, 70); },
  whoosh(t) { hiss(t, 1.1, 0.5, 'bandpass', 260, 2300, 0.9, 0.5); },
  puff(t) { hiss(t, 0.45, 0.6, 'lowpass', 2600, 160, 0.7, 0.01); },
  bell(t) { for (let i = 0; i < 9; i++) for (const [f, a] of [[1, 0.13], [2.76, 0.07], [5.4, 0.03]]) tone(t + i * 0.072, 0.5, a * (1 - i * 0.05), 'sine', 1130 * f, 1128 * f); tone(t, 1.6, 0.1, 'sine', 1130, 1127); },
  mark(t) { tone(t, 0.07, 0.4, 'triangle', 250, 110); hiss(t, 0.08, 0.3, 'bandpass', 3000, 1500, 2); },
};
export function ui(name, delay = 0) { const B = bus(); if (B && opt.sound && B.ac.state === 'running') UI[name](B.ac.currentTime + delay); }
