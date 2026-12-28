// All sound is synthesised. Nothing to download, and it unlocks on the first tap as iOS requires.
let ac, out, noiseBuf, on = true, drum = null, beat = 0, heat = 0;
export function unlock() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; out = ac.createGain(); out.gain.value = on ? 0.8 : 0; out.connect(lim); lim.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    drum = setInterval(music, 90);
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export function setSound(v) { on = v; if (out) out.gain.value = v ? 0.8 : 0; }
export function setHeat(v) { heat = v; }
const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
function hiss(t, d, vol, type, f0, f1, q = 0.8, at = 0.002) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, at, vol, d); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + 0.1); }
function tone(t, d, vol, type, f0, f1, at = 0.002) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); env(g, t, at, vol, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.1); }
const S = {
  ar(v, t) { const p = 0.94 + Math.random() * 0.12; hiss(t, 0.09, 0.5 * v, 'bandpass', 2600 * p, 700, 0.6); hiss(t, 0.2, 0.13 * v, 'lowpass', 1500, 250); tone(t, 0.09, 0.55 * v, 'triangle', 210 * p, 55); },
  sniper(v, t) { hiss(t, 0.14, 0.8 * v, 'bandpass', 1900, 350, 0.5); hiss(t + 0.03, 0.95, 0.24 * v, 'lowpass', 1300, 110); tone(t, 0.25, 0.8 * v, 'triangle', 170, 32); },
  hit(v, t) { hiss(t, 0.028, 0.55, 'highpass', 5200, 3600, 1); tone(t, 0.035, 0.22, 'square', 1500, 900); },
  head(v, t) { S.hit(1, t); tone(t, 0.16, 0.25, 'sine', 2350, 2200); tone(t + 0.012, 0.13, 0.16, 'sine', 3520, 3300); },
  kill(v, t) { S.hit(1, t); tone(t + 0.03, 0.1, 0.22, 'square', 520, 780); tone(t + 0.1, 0.16, 0.2, 'square', 790, 1050); },
  click(v, t) { hiss(t, 0.03, 0.3 * v, 'bandpass', 2300, 1500, 3); tone(t, 0.03, 0.12 * v, 'square', 330, 180); },
  clack(v, t) { hiss(t, 0.05, 0.42 * v, 'bandpass', 1500, 800, 2); tone(t, 0.05, 0.2 * v, 'square', 210, 120); },
  dry(v, t) { hiss(t, 0.02, 0.25, 'bandpass', 3000, 2500, 4); },
  jump(v, t) { hiss(t, 0.16, 0.12, 'bandpass', 500, 1500, 1, 0.03); },
  dash(v, t) { hiss(t, 0.26, 0.32, 'bandpass', 500, 3200, 1.4, 0.05); },
  step(v, t) { hiss(t, 0.06, 0.07, 'lowpass', 750, 260); },
  roar(v, t) { const o = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(125, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.95); m.frequency.value = 31; mg.gain.value = 44; m.connect(mg); mg.connect(o.frequency); f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(420, t); f.frequency.linearRampToValueAtTime(1050, t + 0.25); f.frequency.exponentialRampToValueAtTime(240, t + 1); env(g, t, 0.09, 0.75 * v, 0.95); o.connect(f); f.connect(g); g.connect(out); o.start(t); m.start(t); o.stop(t + 1.2); m.stop(t + 1.2); hiss(t, 0.9, 0.2 * v, 'bandpass', 700, 260, 1, 0.12); },
  hissy(v, t) { hiss(t, 0.45, 0.17 * v, 'highpass', 4200, 6500, 1, 0.08); },
  whoosh(v, t) { hiss(t, 0.5, 0.35 * v, 'bandpass', 900, 240, 1, 0.05); },
  boom(v, t) { hiss(t, 0.6, 0.7 * v, 'lowpass', 1100, 70); tone(t, 0.45, 0.75 * v, 'sine', 115, 28); },
  zap(v, t) { hiss(t, 0.4, 0.7 * v, 'highpass', 1400, 4200, 0.5); tone(t, 0.7, 0.6 * v, 'sawtooth', 90, 30); },
  warn(v, t) { for (let i = 0; i < 3; i++) tone(t + i * 0.13, 0.08, 0.12, 'square', 880, 880); },
  hurt(v, t) { tone(t, 0.2, 0.5, 'triangle', 190, 70); hiss(t, 0.12, 0.35, 'lowpass', 900, 300); },
  down(v, t) { tone(t, 0.9, 0.5, 'sawtooth', 240, 45); },
  up(v, t) { [392, 523, 659, 784].forEach((f, i) => tone(t + i * 0.07, 0.25, 0.2, 'triangle', f, f)); },
  orb(v, t) { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(t + i * 0.055, 0.32, 0.2, 'sine', f, f)); },
  gong(v, t) { for (const [f, a] of [[98, 0.5], [147, 0.3], [233, 0.22], [311, 0.13], [467, 0.08]]) tone(t, 2.3, a, 'sine', f, f * 0.985); hiss(t, 1.2, 0.13, 'bandpass', 1900, 600, 0.6); },
  clear(v, t) { [294, 440, 587, 880].forEach((f, i) => tone(t + i * 0.12, 0.5, 0.2, 'triangle', f, f)); },
};
const last = {};
export function play(name, dist = 0) {
  if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime, v = 1 / (1 + dist * dist / 900);
  if (v < 0.04 || t - (last[name] || -1) < 0.03) return; last[name] = t; S[name](v, t);
}
// Taiko loop. Heat (0 to 1) adds hits as the fight builds.
let next = 0;
function music() {
  if (!ac || ac.state !== 'running' || !on || heat <= 0) { next = 0; return; }
  if (next < ac.currentTime) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.2) { const b = beat++ % 16, big = b === 0 || b === 6 || b === 10, small = heat > 0.4 && (b === 3 || b === 8 || b === 13 || b === 14); if (big) tone(next, 0.32, 0.3, 'sine', 95, 42); if (small) tone(next, 0.13, 0.16, 'sine', 190, 105); if (heat > 0.8 && b % 2) hiss(next, 0.03, 0.05, 'highpass', 5000, 5000); next += 0.155; }
}
