// All sound is synthesised. Nothing to download, and it unlocks on the first tap as iOS requires.
import { shot as fire, tail, part, SHOT } from './shots.js';
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}      // iOS: a game's sound should not hang on the ring switch
let ac, out, wet, noiseBuf, whir, wind, on = true, drum = null, beat = 0, heat = 0;
export function unlock() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; out = ac.createGain(); out.gain.value = on ? 0.8 : 0; out.connect(lim); lim.connect(ac.destination);
    // Canyon echo: a short synthetic impulse response. This is what makes gunshots sound outdoors.
    const ir = ac.createBuffer(2, ac.sampleRate * 1.3, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / ac.sampleRate, e = Math.exp(-t * 4.6) + (t > 0.19 && t < 0.24 ? 0.5 : 0) + (t > 0.4 && t < 0.46 ? 0.25 : 0); lp += ((Math.random() * 2 - 1) * e - lp) * 0.32; d[i] = lp; } } const cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = 0.5; wet.connect(cv); cv.connect(out);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const w = ac.createBufferSource(), wf = ac.createBiquadFilter(), wg = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(); w.buffer = noiseBuf; w.loop = true; wf.type = 'bandpass'; wf.frequency.value = 320; wf.Q.value = 0.9; wg.gain.value = 0.05; lfo.frequency.value = 0.11; lg.gain.value = 0.03; lfo.connect(lg); lg.connect(wg.gain); w.connect(wf); wf.connect(wg); wg.connect(out); w.start(); lfo.start(); wind = wg;
    const o = ac.createOscillator(), of = ac.createBiquadFilter(), og = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 60; of.type = 'lowpass'; of.frequency.value = 900; og.gain.value = 0; o.connect(of); of.connect(og); og.connect(out); o.start(); whir = { o, og };
    drum = setInterval(music, 90); mind();
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
// iOS stops the sound for a call, Siri, the lock screen or unplugged headphones, and only lets it back on after a touch. Now and then it claims to be running while its clock stands still.
const revive = () => { if (ac && ac.state !== 'running' && ac.state !== 'closed' && !document.hidden) ac.resume().catch(() => {}); };
const mind = () => { for (const n of ['touchend', 'click', 'keydown']) addEventListener(n, revive, { capture: true, passive: true }); document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend().catch(() => {}); else revive(); }); };
let clock = -1, still = 0; const pulse = () => { if (document.hidden || ac.state !== 'running') return; still = ac.currentTime === clock ? still + 1 : 0; clock = ac.currentTime; if (still > 14) { still = 0; ac.suspend().then(() => ac.resume()).catch(() => {}); } };
export function setSound(v) { on = v; if (out) out.gain.value = v ? 0.8 : 0; }
export function setHeat(v) { heat = v; }
export const bus = () => ac && { ac, out, noise: noiseBuf };      // for score.js
let echo = false;
let spun = 0; export function spin(v) { if (!whir || v === spun) return; spun = v;      // only changes: a lasting node remembers every one it was ever sent
  whir.og.gain.setTargetAtTime(v * 0.13, ac.currentTime, 0.04); whir.o.frequency.setTargetAtTime(50 + v * 190, ac.currentTime, 0.05); }
const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
function hiss(t, d, vol, type, f0, f1, q = 0.8, at = 0.002) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, at, vol, d); s.connect(f); f.connect(g); g.connect(out); if (echo) g.connect(wet); s.start(t, Math.random()); s.stop(t + d + 0.1); }
function tone(t, d, vol, type, f0, f1, at = 0.002) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); env(g, t, at, vol, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.1); }
export const live = () => (ac && on && ac.state === 'running' ? ac : null);
export { hiss, tone, throat };
const S = {
  ar(v, t) { const p = 0.94 + Math.random() * 0.12; hiss(t, 0.09, 0.5 * v, 'bandpass', 2600 * p, 700, 0.6); hiss(t, 0.2, 0.13 * v, 'lowpass', 1500, 250); tone(t, 0.09, 0.55 * v, 'triangle', 210 * p, 55); },
  sniper(v, t) { hiss(t, 0.14, 0.8 * v, 'bandpass', 1900, 350, 0.5); hiss(t + 0.03, 0.95, 0.24 * v, 'lowpass', 1300, 110); tone(t, 0.25, 0.8 * v, 'triangle', 170, 32); },
  hit(v, t) { hiss(t, 0.028, 0.55, 'highpass', 5200, 3600, 1); tone(t, 0.035, 0.22, 'square', 1500, 900); },
  head(v, t) { S.hit(1, t); tone(t, 0.16, 0.25, 'sine', 2350, 2200); tone(t + 0.012, 0.13, 0.16, 'sine', 3520, 3300); },
  kill(v, t) { S.hit(1, t); tone(t + 0.03, 0.1, 0.22, 'square', 520, 780); tone(t + 0.1, 0.16, 0.2, 'square', 790, 1050); },
  click(v, t) { hiss(t, 0.03, 0.3 * v, 'bandpass', 2300, 1500, 3); tone(t, 0.03, 0.12 * v, 'square', 330, 180); },
  clack(v) { foley(2, 0.5 * v); },
  magout(v) { foley(0, 0.55 * v); }, magin(v) { foley(1, 0.8 * v); },
  land(v, t) { hiss(t, 0.12, 0.3, 'lowpass', 500, 120); }, swish(v, t) { hiss(t, 0.2, 0.32, 'bandpass', 900, 4200, 1.6, 0.05); }, slice(v, t) { hiss(t, 0.12, 0.6, 'bandpass', 3200, 700, 1); hiss(t + 0.03, 0.16, 0.45, 'lowpass', 700, 200); },
  growl(v, t) { const f = 70 + Math.random() * 50; throat(t, 0.55 + Math.random() * 0.4, 0.34 * v, f, f * 0.62, 23 + Math.random() * 12, 520); hiss(t, 0.5, 0.09 * v, 'highpass', 3600, 6000, 1, 0.1); },
  die(v, t) { throat(t, 0.5, 0.4 * v, 150, 52, 34, 700); hiss(t, 0.18, 0.3 * v, 'lowpass', 900, 200); },
  crack(v, t) { hiss(t, 0.09, 0.8 * v, 'bandpass', 900, 350, 1.2); tone(t, 0.1, 0.5 * v, 'triangle', 210, 80); hiss(t + 0.07, 0.12, 0.35 * v, 'bandpass', 1500, 500, 1); }, hammer(v, t) { tone(t, 0.07, 0.6 * v, 'triangle', 320, 130); hiss(t, 0.05, 0.5 * v, 'bandpass', 1900, 900, 2); },
  door(v, t) { hiss(t, 0.9, 0.6, 'lowpass', 900, 90); tone(t, 0.6, 0.5, 'sawtooth', 70, 30); hiss(t + 0.15, 0.3, 0.4, 'bandpass', 700, 250); }, buy(v, t) { tone(t, 0.08, 0.22, 'square', 660, 660); tone(t + 0.07, 0.16, 0.22, 'square', 990, 990); hiss(t + 0.05, 0.05, 0.4, 'bandpass', 1800, 900, 2); },
  perk(v, t) { [294, 370, 440, 587].forEach((f, i) => tone(t + i * 0.1, 0.4, 0.2 * v, 'triangle', f, f * 1.01)); }, power(v, t) { for (const f of [110, 165, 220, 277]) tone(t, 1.5, 0.17 * v, 'sawtooth', f * 0.5, f); hiss(t, 1.1, 0.2 * v, 'bandpass', 400, 3000, 1, 0.3); },
  box(v, t) { [523, 494, 440, 415, 440, 494, 523, 587, 659, 587, 523, 494].forEach((f, i) => { tone(t + i * 0.29, 0.34, 0.16 * v, 'triangle', f, f); tone(t + i * 0.29, 0.3, 0.05 * v, 'sine', f * 3, f * 3); }); }, laugh(v, t) { for (let i = 0; i < 6; i++) throat(t + i * 0.17, 0.13, 0.5, 150 - i * 9, 95, 30, 800); },
  thunder(v, t) { hiss(t, 0.3, 0.8 * v, 'highpass', 1400, 4200, 0.5); hiss(t + 0.05, 1.2, 0.6 * v, 'lowpass', 500, 60); tone(t, 0.7, 0.6 * v, 'sawtooth', 90, 30); },
  dry(v, t) { hiss(t, 0.02, 0.25, 'bandpass', 3000, 2500, 4); },
  jump(v, t) { hiss(t, 0.16, 0.12, 'bandpass', 500, 1500, 1, 0.03); },
  dash(v, t) { hiss(t, 0.26, 0.32, 'bandpass', 500, 3200, 1.4, 0.05); },
  step(v, t) { hiss(t, 0.06, 0.07, 'lowpass', 750, 260); },
  roar(v, t) { const o = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(125, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.95); m.frequency.value = 31; mg.gain.value = 44; m.connect(mg); mg.connect(o.frequency); f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(420, t); f.frequency.linearRampToValueAtTime(1050, t + 0.25); f.frequency.exponentialRampToValueAtTime(240, t + 1); env(g, t, 0.09, 0.75 * v, 0.95); o.connect(f); f.connect(g); g.connect(out); o.start(t); m.start(t); o.stop(t + 1.2); m.stop(t + 1.2); hiss(t, 0.9, 0.2 * v, 'bandpass', 700, 260, 1, 0.12); },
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
function throat(t, d, vol, f0, f1, rate, form) { const o = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); m.frequency.value = rate; mg.gain.value = f0 * 0.4; m.connect(mg); mg.connect(o.frequency); f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(form, t); f.frequency.linearRampToValueAtTime(form * 1.7, t + d * 0.35); f.frequency.exponentialRampToValueAtTime(form * 0.5, t + d); env(g, t, 0.05, vol, d); o.connect(f); f.connect(g); g.connect(out); o.start(t); m.start(t); o.stop(t + d + 0.15); m.stop(t + d + 0.15); }
/* Guns. Each has a few takes rendered to buffers (shots.js), so a shot is one or two voices instead of a dozen oscillators. */
const BUF = {}, near = [], away = []; let jobs = null, rig = null, tick = 0, hall = false, count = 0, tinkT = 0;
const buf = (key, make) => BUF[key] ||= (() => { const d = make(ac.sampleRate), b = ac.createBuffer(1, d.length, ac.sampleRate); b.getChannelData(0).set(d); return b; })();
const take = (id, i) => buf(id + i, r => fire(r, id, i)), room = (ins, i) => buf((ins ? 'in' : 'out') + i, r => tail(r, ins, i)), piece = k => buf('part' + k, r => part(r, k));
// Called every frame. Once sound runs it writes one buffer now and then, the starting pistol first, until all are there. A shot that comes early writes its own.
export function prep() {
  if (jobs && !jobs.length || !ac || ac.state !== 'running') return; if (!rig) build(); if (++tick % 4) return;
  jobs ||= [...Array.from({ length: SHOT.pistol.n }, (_, i) => () => take('pistol', i)), ...[0, 1, 2, 3, 4, 5].map(k => () => piece(k)), ...[0, 1].flatMap(i => [() => room(true, i), () => room(false, i)]), ...Object.keys(SHOT).filter(id => id !== 'pistol').flatMap(id => Array.from({ length: SHOT[id].n }, (_, i) => () => take(id, i)))]; jobs.shift()();
}
// Fixed lanes: a new shot takes over the oldest lane, so a long burst can never pile up voices. Everything then runs through a quick limiter and a soft clip, so peaks round off instead of crackling.
function build() {
  const lane = (list, n, to) => { for (let i = 0; i < n; i++) { const g = ac.createGain(); g.connect(to); list.push({ g, s: null }); } }, comp = ac.createDynamicsCompressor(), soft = ac.createWaveShaper(), far = ac.createBiquadFilter(), c = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2; c[i] = Math.tanh(x * 1.1) * 0.97; }
  comp.threshold.value = -13; comp.ratio.value = 3.5; comp.knee.value = 8; comp.attack.value = 0.004; comp.release.value = 0.09; soft.curve = c; const trim = ac.createGain(); trim.gain.value = 0.62; far.type = 'lowpass'; far.frequency.value = 1900; far.Q.value = 0.4; far.connect(out); lane(near, 7, out); lane(away, 5, far); out.disconnect(); out.connect(comp); comp.connect(trim); trim.connect(soft); soft.connect(ac.destination); rig = { n: 0, f: 0, k: 0 };
}
function voice(b, t, vol, rate, far) { if (!rig) build(); const list = far ? away : near, L = list[(far ? rig.f++ : rig.n++) % list.length], s = ac.createBufferSource(); if (L.s) try { L.s.stop(t); } catch {} L.s = s; s.buffer = b; s.playbackRate.value = rate; L.g.gain.cancelScheduledValues(0); L.g.gain.setValueAtTime(vol, t); s.connect(L.g); s.start(t); s.stop(t + b.duration / rate + 0.02); }
const foley = (k, vol) => voice(piece(k), ac.currentTime, vol, 0.95 + Math.random() * 0.1);
export function inside(v) { hall = v; }
let shotAt = 0;
export function shot(id, dist = 0, up = 0) {
  if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime, v = 1 / (1 + dist * dist / 500); if (v < 0.05 || (dist && t - shotAt < 0.05)) return; shotAt = t; const R = Math.random;
  if (id === 'storm' || id === 'crossbow') { echo = true; if (id === 'storm') { hiss(t, 0.35, 0.6 * v, 'highpass', 900, 5200, 0.6); tone(t, 0.45, 0.5 * v, 'sawtooth', 880, 60); } else { tone(t, 0.12, 0.6 * v, 'triangle', 420, 90); hiss(t, 0.16, 0.3 * v, 'bandpass', 1600, 500, 1.5); } echo = false; return; }
  const s = SHOT[id] || SHOT.ar, n = SHOT[id] ? id : 'ar', far = dist > 14, slow = s.len > 0.5, i = (count + 1 + (R() * (s.n - 1) | 0)) % s.n; count = i;      // never the same take twice running
  voice(take(n, i), t + (slow ? 0 : R() * 0.004), v * (0.88 + R() * 0.2), 0.96 + R() * 0.08, far); if (slow || !(++rig.k % 3)) voice(room(hall, R() * 2 | 0), t, v * (slow ? 0.75 : 0.26), 0.9 + R() * 0.2, far); if (up) tone(t, 0.1, 0.12 * v, 'sawtooth', 1700, 300);
}
export const kit = () => ac && on && ac.state === 'running' ? { ac, out, wet, noise: noiseBuf, tone, hiss, env } : null;      // for sounds kept in other files
// The burst is over: what is left is the place answering.
export function ring(run) { if (ac && on && rig && ac.state === 'running') voice(room(hall, Math.random() * 2 | 0), ac.currentTime, Math.min(0.85, 0.3 + run * 0.05), 0.92 + Math.random() * 0.12); }
export function tinkle(s) { if (!ac || !on || !rig || ac.currentTime - tinkT < 0.045) return; tinkT = ac.currentTime; voice(piece(3 + (Math.random() * 3 | 0)), tinkT, 0.05 + Math.random() * 0.07, (0.92 + Math.random() * 0.2) / Math.sqrt(s), true); }
const last = {};
export function play(name, dist = 0) {
  if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime, v = 1 / (1 + dist * dist / 900);
  if (v < 0.04 || t - (last[name] || -1) < 0.03) return; last[name] = t; S[name](v, t);
}
// Taiko loop. Heat (0 to 1) adds hits as the fight builds.
let next = 0;
function music() {
  pulse();
  if (!ac || ac.state !== 'running' || !on || heat <= 0) { next = 0; return; }
  if (next < ac.currentTime) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.2) { const b = beat++ % 16, big = b === 0 || b === 6 || b === 10, small = heat > 0.4 && (b === 3 || b === 8 || b === 13 || b === 14); if (big) tone(next, 0.32, 0.3, 'sine', 95, 42); if (small) tone(next, 0.13, 0.16, 'sine', 190, 105); if (heat > 0.8 && b % 2) hiss(next, 0.03, 0.05, 'highpass', 5000, 5000); next += 0.155; }
}
