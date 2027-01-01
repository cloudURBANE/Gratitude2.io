// All sound is synthesised. Nothing to download, and it unlocks on the first tap as iOS requires.
import { shot as fire, tail, part, hand, hasHand, SHOT } from './shots.js';
import { grit, TAKES, RATE } from './grit.js';
import { GUNS } from '../shared/guns.js';
import { piece as begin, whole, setSwaps, PIECES, AIR } from './pieces.js';
// Ambient mixes with other apps on iOS. Don't claim an audio session on page load.
let ac, out, wet, noiseBuf, whir, on = true, heat = 0;
export function unlock() {
  if (!on) return;
  if (!ac) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {}
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; out = ac.createGain(); out.gain.value = on ? 0.8 : 0; out.connect(lim); lim.connect(ac.destination);
    // Canyon echo: a short synthetic impulse response. This is what makes gunshots sound outdoors.
    const ir = ac.createBuffer(2, ac.sampleRate * 1.3, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / ac.sampleRate, e = Math.exp(-t * 4.6) + (t > 0.19 && t < 0.24 ? 0.5 : 0) + (t > 0.4 && t < 0.46 ? 0.25 : 0); lp += ((Math.random() * 2 - 1) * e - lp) * 0.32; d[i] = lp; } } const cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = 0.5; wet.connect(cv); cv.connect(out);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const o = ac.createOscillator(), of = ac.createBiquadFilter(), og = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 60; of.type = 'lowpass'; of.frequency.value = 900; og.gain.value = 0; o.connect(of); of.connect(og); og.connect(out); o.start(); whir = { o, og };
    setInterval(under, 250); mind();
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
// iOS stops the sound for a call, Siri, the lock screen or unplugged headphones, and only lets it back on after a touch. Now and then it claims to be running while its clock stands still.
const revive = () => { if (on && ac && ac.state !== 'running' && ac.state !== 'closed' && !document.hidden) ac.resume().catch(() => {}); };
const mind = () => { for (const n of ['touchend', 'click', 'keydown']) addEventListener(n, revive, { capture: true, passive: true }); document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend().catch(() => {}); else revive(); }); };
let clock = -1, still = 0; const pulse = () => { if (!on || document.hidden || ac.state !== 'running') return; still = ac.currentTime === clock ? still + 1 : 0; clock = ac.currentTime; if (still > 5) { still = 0; ac.suspend().then(revive).catch(() => {}); } };
export function setSound(v) {
  const enabling = v && !on;
  on = v;
  if (out) out.gain.value = v ? 0.8 : 0;
  if (!v && ac) ac.suspend().catch(() => {});
  if (enabling) unlock();
}
export function setHeat(v) { heat = v; }
export const bus = () => ac && { ac, out, noise: noiseBuf };      // for score.js
let spun = 0; export function spin(v) { if (!whir || v === spun) return; spun = v;      // only changes: a lasting node remembers every one it was ever sent
  whir.og.gain.setTargetAtTime(v * 0.13, ac.currentTime, 0.04); whir.o.frequency.setTargetAtTime(50 + v * 190, ac.currentTime, 0.05); }
const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
function hiss(t, d, vol, type, f0, f1, q = 0.8, at = 0.002) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, at, vol, d); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + 0.1); }
function tone(t, d, vol, type, f0, f1, at = 0.002) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); env(g, t, at, vol, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.1); }
export const live = () => (ac && on && ac.state === 'running' ? ac : null);
export { hiss, tone };
// How loud each sound of grit.js is, and which one a moment in the game asks for
const LOUD = { groan: 0.5, snarl: 0.75, gasp: 0.7, shriek: 0.6, brute: 0.85, bones: 0.55, gear: 0.5, wreck: 0.6, hit: 0.5, head: 0.8, kill: 0.6, slice: 0.8, crack: 0.8, hammer: 0.7, door: 0.95, buy: 0.6, dry: 0.7, step: 0.2, land: 0.45, roar: 0.95, boom: 1, thunder: 1, whoosh: 0.5, warn: 0.65, zap: 0.7, hurt: 0.75, heart: 0.8, down: 0.85, breath: 0.8, round: 0.62, clear: 0.42, boss: 0.7, over: 0.5, perk: 0.6, power: 0.75,
  box: 0.5, boxWin: 0.45, boxWonder: 0.72, boxBed: 0.4, boxShut: 0.75, boxLeave: 0.7, ping: 0.6, galeShot: 1, lodeShot: 1, lodePull: 0.75, lodeCrush: 1, bow: 0.9, bolt: 1 };
// The wire: a steel snap and the line singing out, the bite, and the drum winding in
let drum = null;
export function reel(v) {
  if (!v) { if (drum) { drum.g.gain.setTargetAtTime(0, ac.currentTime, 0.04); drum.o.stop(ac.currentTime + 0.3); drum.n.stop(ac.currentTime + 0.3); drum = null; } return; } if (!ac || !on || ac.state !== 'running' || drum) return;
  const t = ac.currentTime, o = ac.createOscillator(), n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), q = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(46, t); o.frequency.exponentialRampToValueAtTime(118, t + 0.7); n.buffer = noiseBuf; n.loop = true; f.type = 'bandpass'; f.Q.value = 2.6; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(2300, t + 0.8); q.gain.value = 1.4; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13, t + 0.06); o.connect(f); n.connect(q); q.connect(f); f.connect(g); g.connect(out); o.start(t); n.start(t); drum = { o, n, g };
}
const ALL = { ...TAKES, ...PIECES }, AS = { gong: 'round', up: 'breath' }, OWN = {
  click(v) { foley(0, 0.3 * v); }, clack(v) { foley(2, 0.5 * v); }, magout(v) { foley(0, 0.55 * v); }, magin(v) { foley(1, 0.8 * v); },
  wire(v, t) { foley(2, 0.7 * v); tone(t, 0.09, 0.5 * v, 'triangle', 210, 60); hiss(t + 0.01, 0.26, 0.34 * v, 'bandpass', 5200, 1500, 2.2, 0.01); }, latch(v, t) { foley(2, 0.9 * v); tone(t, 0.3, 0.16 * v, 'triangle', 1480, 1390); tone(t, 0.2, 0.09 * v, 'sine', 2730, 2600); hiss(t, 0.09, 0.5 * v, 'bandpass', 1500, 500, 0.9); },
  swish(v, t) { hiss(t, 0.18, 0.3, 'bandpass', 700, 2600, 1.1, 0.05); }, jump(v, t) { hiss(t, 0.14, 0.12, 'bandpass', 420, 900, 0.8, 0.03); },
};
/* Guns. Each has a few takes rendered to buffers (shots.js), so a shot is one or two voices instead of a dozen oscillators. */
const BUF = {}, near = [], away = [], mob = []; let jobs = null, rig = null, tick = 0, hall = false, count = 0, tinkT = 0;
const buf = (key, make) => BUF[key] ||= (() => { const d = make(ac.sampleRate), b = ac.createBuffer(1, d.length, ac.sampleRate); b.getChannelData(0).set(d); return b; })();
const take = (id, i) => buf(id + i, r => fire(r, id, i)), room = (ins, i) => buf((ins ? 'in' : 'out') + i, r => tail(r, ins, i)), piece = k => buf('part' + k, r => part(r, k)), grip = (id, k) => buf(`hand ${id} ${k}`, r => hand(r, id, k));
const half = {}, keep = (key, d) => { const L = Array.isArray(d) ? d : [d], b = ac.createBuffer(L.length, L[0].length, RATE); L.forEach((q, i) => b.getChannelData(i).set(q)); delete half[key]; return BUF[key] = b; };
const rough = (name, i) => { const key = name + '.' + i; if (BUF[key]) return BUF[key]; if (!PIECES[name]) return keep(key, grit(name, i)); const g = half[key]; if (!g) return keep(key, whole(name, i)); let q; do q = g.next(); while (!q.done); return keep(key, q.value); };
// Called every frame. Once sound runs it writes one short buffer now and then, the starting pistol first, until all are there. A long piece is written over many frames, about 3 ms in each. A sound that comes early is finished on the spot.
const slow = (name, i = 0) => () => { const key = name + '.' + i; if (BUF[key]) return; const g = half[key] ||= begin(name, i), t = performance.now(); let q; do q = g.next(); while (!q.done && performance.now() - t < 2.5); if (q.done) keep(key, q.value); else return true; };
const takes = id => Array.from({ length: ALL[id] }, (_, i) => PIECES[id] ? slow(id, i) : () => { rough(id, i); }), shots = id => Array.from({ length: SHOT[id].n }, (_, i) => () => { take(id, i); });
const ofAir = n => [...Object.keys(AIR[n].beds), ...AIR[n].now.map(q => q[0])].flatMap(takes);
let going = null; export function prep() {
  if (jobs && !jobs.length && !going || !ac || ac.state !== 'running') return; if (!rig) build(); if (!going && ++tick % 4) return;
  jobs ||= [...shots('pistol'), ...[0, 1, 2, 3, 4, 5].map(k => () => { piece(k); }), ...takes('round'), ...[0, 1].flatMap(i => [() => { room(true, i); }, () => { room(false, i); }]), ...ofAir(where), ...['step', 'groan', 'bones', 'hit', 'head', 'kill', 'dread', 'box', 'boxWin', 'boxBed', 'boxWonder', 'boxShut', 'clear'].flatMap(takes), ...Object.keys(SHOT).filter(id => id !== 'pistol').flatMap(shots), ...GUNS.flatMap(g => [1, 2, 3, 4].filter(k => hasHand(g.id, k)).map(k => () => { grip(g.id, k); })), ...Object.keys(ALL).filter(n => !/^z[A-Z]|^place/.test(n)).flatMap(takes)];
  const j = going || jobs.shift(); going = j() ? j : null;
}
// Fixed lanes: a new shot takes over the oldest lane, so a long burst can never pile up voices. Everything then runs through a quick limiter and a soft clip, so peaks round off instead of crackling.
function build() {
  const lane = (list, n, to) => { for (let i = 0; i < n; i++) { const g = ac.createGain(); g.connect(to); list.push({ g, s: null }); } }, comp = ac.createDynamicsCompressor(), soft = ac.createWaveShaper(), far = ac.createBiquadFilter(), c = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2; c[i] = Math.tanh(x * 1.1) * 0.97; }
  comp.threshold.value = -13; comp.ratio.value = 3.5; comp.knee.value = 8; comp.attack.value = 0.004; comp.release.value = 0.09; soft.curve = c; const trim = ac.createGain(); trim.gain.value = 0.62; far.type = 'lowpass'; far.frequency.value = 1900; far.Q.value = 0.4; far.connect(out); lane(near, 7, out); lane(away, 5, far); for (let i = 0; i < 12; i++) { const g = ac.createGain(), f = ac.createBiquadFilter(), p = ac.createStereoPanner?.(); f.type = 'lowpass'; f.Q.value = 0.3; g.connect(f); if (p) { f.connect(p); p.connect(out); } else f.connect(out); mob.push({ g, f, p, s: null, end: 0 }); } out.disconnect(); out.connect(comp); comp.connect(trim); trim.connect(soft); soft.connect(ac.destination); rig = { n: 0, f: 0, k: 0 };
}
function voice(b, t, vol, rate, far) { if (!rig) build(); const list = far ? away : near, L = list[(far ? rig.f++ : rig.n++) % list.length], s = ac.createBufferSource(); if (L.s) try { L.s.stop(t); } catch {} L.s = s; s.buffer = b; s.playbackRate.value = rate; L.g.gain.cancelScheduledValues(0); L.g.gain.setValueAtTime(vol, t); s.connect(L.g); s.start(t); s.stop(t + b.duration / rate + 0.02); }
// Everything that is not a gun: from its own side, and duller the further off it is. A free lane if there is one, else the one that ends first.
function scrape(name, vol, dist, side, rate) {
  if (!rig) build(); const t = ac.currentTime, n = ALL[name], i = picks[name] = ((picks[name] ?? -1) + 1 + (n > 2 ? Math.random() * (n - 1) | 0 : 0)) % n, b = rough(name, i); let L = mob[0]; for (const l of mob) if (l.end < L.end) L = l; if (L.s) try { L.s.stop(t); } catch {}
  const s = L.s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; L.end = t + b.duration / rate; L.name = name; L.f.frequency.value = Math.max(700, 11000 / (1 + dist * dist / 260)); if (L.p) L.p.pan.value = side; L.g.gain.cancelScheduledValues(0); L.g.gain.setValueAtTime(vol, t); s.connect(L.g); s.start(t); if (!ROOMY.has(name) && (hall || dist > 18)) { L.wet ||= (() => { const g = ac.createGain(); L.f.connect(g); g.connect(wet); return g; })(); L.wet.gain.value = 0.35; } else if (L.wet) L.wet.gain.value = 0;
}
const picks = {}; let side = 0;
// These were written with their own hall around them, and are in tune with each other: no echo on top, no change of speed
const ROOMY = new Set(Object.keys(PIECES).filter(n => !['ping', 'bow', 'bolt'].includes(n)));
export function hush(name, fade = 0.2) { if (ac) for (const L of mob) if (L.name === name && L.s && L.end > ac.currentTime) { const t = ac.currentTime; L.g.gain.cancelScheduledValues(0); L.g.gain.setTargetAtTime(0, t, fade / 3); try { L.s.stop(t + fade * 1.6); } catch {} L.end = t + fade * 1.6; } }
// The mystery box, by the first number of the game's 'T' event: 1 it opens, 2 it offers a gun, 3 it leaves, 0 it shuts, softer when somebody took the gun. The tune falls on the swaps of client/box.js
export const swaps = a => { setSwaps(a); delete BUF['box.0']; delete half['box.0']; };
let spot = [0, 0]; export function chest(stage, dist = 0, wonder = false, taken = false) {
  let s = dist ? side : 0; if (stage === 1) spot = [dist, s]; if (stage === 3) [dist, s] = spot;      // by now the game may have the box at its new place
  const v = 1 / (1 + dist * dist / 700); side = 0; if (!live()) return; const go = (n, k = 1) => v * k > 0.03 && scrape(n, LOUD[n] * v * k, dist, s, 1);
  if (stage === 1) go('box'); else hush('box', stage === 3 ? 0.06 : 0.2); if (stage === 2) { go(wonder ? 'boxWonder' : 'boxWin'); go('boxBed'); } if (stage === 3) go('boxLeave'); if (stage === 0) { hush('boxBed', 0.25); go('boxShut', taken ? 0.55 : 1); }
}
// A gun in the hands: 1 to 3 are its cues in shared/guns.js, 4 the bolt or pump between shots. A magazine gun with rounds left needs no bolt at the end
const MAG = new Set(['scar', 'ppsh', 'ak', 'lmg']);
export function cue(id, k, dry = true) { if (!live()) return; const own = hasHand(id, k); if (k === 3 && !dry && (!own || MAG.has(id))) return; if (own) voice(grip(id, k), ac.currentTime, 0.62, 0.97 + Math.random() * 0.06); else play(['magout', 'magin', 'clack', 'clack'][k - 1]); }
// Which side the next sound comes from, -1 left to 1 right
export function from(v) { side = v; }
const foley = (k, vol) => voice(piece(k), ac.currentTime, vol, 0.95 + Math.random() * 0.1);
export function inside(v) { if (where === 'own') { hall = v; level = v ? 1 : 0; } }
// Which air this is: a name in AIR (pieces.js), then 0 outside, 1 inside, 2 below ground. Cheap enough for every frame; its loops are written when it is first named. air('own') goes back
let where = 'own', level = 0; const wait = {};
export function air(name, lv = 0) { if (name !== where) { where = name; if (jobs) jobs.unshift(...ofAir(name)); for (const [n, a] of AIR[name].now) wait[n] = a * (0.3 + Math.random() * 0.5) + (ac?.currentTime || 0); } level = lv; if (name !== 'own') hall = lv > 0; }
let shotAt = 0; const WILD = { storm: 'bolt', crossbow: 'bow', gale: 'galeShot', lodestone: 'lodeShot' };
export function shot(id, dist = 0, up = 0) {
  if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime, v = 1 / (1 + dist * dist / 500); if (v < 0.05 || (dist && t - shotAt < 0.05)) return; shotAt = t; const R = Math.random;
  if (WILD[id]) { const n = WILD[id], i = picks[n] = ((picks[n] ?? -1) + 1) % ALL[n]; last[n] = t; voice(rough(n, i), t, LOUD[n] * v * (0.92 + R() * 0.12), 0.97 + R() * 0.06, dist > 14); voice(room(hall, R() * 2 | 0), t, v * 0.6, 0.9 + R() * 0.2, dist > 14); if (up) tone(t, 0.14, 0.4 * v, 'sine', 150, 42); return; }
  const s = SHOT[id] || SHOT.ar, n = SHOT[id] ? id : 'ar', far = dist > 14, slow = s.len > 0.5, i = (count + 1 + (R() * (s.n - 1) | 0)) % s.n; count = i;      // never the same take twice running
  voice(take(n, i), t + (slow ? 0 : R() * 0.004), v * (0.88 + R() * 0.2), 0.96 + R() * 0.08, far); if (slow || !(++rig.k % 3)) voice(room(hall, R() * 2 | 0), t, v * (slow ? 0.75 : 0.26), 0.9 + R() * 0.2, far); if (up) tone(t, 0.14, 0.4 * v, 'sine', 150, 42);
}
export const kit = () => ac && on && ac.state === 'running' ? { ac, out, wet, noise: noiseBuf, tone, hiss, env } : null;      // for sounds kept in other files
// The burst is over: what is left is the place answering.
export function ring(run) { if (ac && on && rig && ac.state === 'running') voice(room(hall, Math.random() * 2 | 0), ac.currentTime, Math.min(0.85, 0.3 + run * 0.05), 0.92 + Math.random() * 0.12); }
export function tinkle(s) { if (!ac || !on || !rig || ac.currentTime - tinkT < 0.045) return; tinkT = ac.currentTime; voice(piece(3 + (Math.random() * 3 | 0)), tinkT, 0.05 + Math.random() * 0.07, (0.92 + Math.random() * 0.2) / Math.sqrt(s), true); }
const last = {};
export function play(name, dist = 0, rate = 1) {
  const at = dist ? side : 0; side = 0; if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime, v = 1 / (1 + dist * dist / 700); name = AS[name] || name;
  if (v < 0.03 || t - (last[name] || -1) < 0.035) return; last[name] = t; if (OWN[name]) OWN[name](v, t); else scrape(name, LOUD[name] * v, dist, at, ROOMY.has(name) && !/Shot|lode/.test(name) ? rate : rate * (0.94 + Math.random() * 0.12));
}
// What lies under it all: the air of the place, a low drone that comes up with the fight, a high thread and digging basses when you are surrounded, and your heart when you are nearly gone.
const beds = {}; let weak = 0, beatAt = 0;
export function setWeak(v) { weak = v; }
function under() {
  pulse(); if (!ac || ac.state !== 'running' || !on) return; const t = ac.currentTime, A = AIR[where], want = { dread: heat > 0 ? 0.05 + heat * 0.13 : 0, strain: heat >= 1 ? 0.13 : 0 }; for (const n in A.beds) want[n] = heat > 0 ? A.beds[n][level] : 0; for (const n in beds) want[n] ??= 0;
  for (const n in want) { const v = want[n]; let b = beds[n]; if (!b) { if (!v || !BUF[n + '.0']) continue; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = BUF[n + '.0']; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(out); s.start(); b = beds[n] = { g, v: 0 }; } if (b.v !== v) { b.v = v; b.g.gain.setTargetAtTime(v, t, n === 'strain' ? 2.6 : 1.4); } }
  if (heat > 0) for (const [n, a, b, vol] of A.now) if (t > wait[n]) { wait[n] = t + a + Math.random() * (b - a); if (vol[level] && BUF[n + '.0']) scrape(n, vol[level] * (0.8 + Math.random() * 0.3), 0, Math.random() * 1.4 - 0.7, 1); }
  if (weak > 0 && t > beatAt) { beatAt = t + 1.05 - weak * 0.4; scrape('heart', 0.4 + weak * 0.5, 0, 0, 1); }
}
