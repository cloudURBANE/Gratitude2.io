// The sound of the place: dry throats, bone, timber, iron, thunder and wind. Every sound is written sample by sample into a buffer
// once, like the gunshots in shots.js, so nothing is downloaded and playing one costs a single voice. No beeps. Music and the box are in pieces.js.
const { sin, cos, exp, tanh, abs, max, min, PI, pow } = Math, TAU = 2 * PI;
export const RATE = 24000;      // plenty for these, and half the work for an old phone
const dice = s => () => { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; const t = Math.imul(s ^ s >>> 12, 0x297a2d39); return ((t ^ t >>> 15) >>> 0) / 4294967296; };
const make = s => new Float32Array(s * RATE | 0), at = (u, ...p) => { let i = 0; while (i < p.length - 4 && u > p[i + 2]) i += 2; const k = min(1, max(0, (u - p[i]) / (p[i + 2] - p[i] || 1))); return p[i + 1] + (p[i + 3] - p[i + 1]) * k; };      // a value that moves through points: position, level, position, level
// Resonator, low and band outputs, safe to sweep
class Res { constructor(q) { this.k = 1 / q; this.l = this.b = 0; this.g = this.f = 0; } run(x, f) { if (f !== this.f) { this.f = f; this.g = Math.tan(PI * min(f, RATE * 0.45) / RATE); } const g = this.g, h = (x - this.l - (this.k + g) * this.b) / (1 + g * (this.k + g)), b = g * h + this.b, l = g * b + this.l; this.b = g * h + b; this.l = g * b + l; this.lo = l; return b * this.k; } }
function done(d, peak = 0.9, drive = 1, fade = 0.03) { let lp = 0, hi = 0; const k = 1 - exp(-TAU * 28 / RATE); for (let i = 0; i < d.length; i++) { lp += (d[i] - lp) * k; d[i] = tanh((d[i] - lp) * drive); hi = max(hi, abs(d[i])); } const n = fade * RATE | 0, g = peak / (hi || 1); for (let i = 0; i < d.length; i++) d[i] *= g * min(1, (d.length - i) / n); return d; }
// A throat: uneven glottal pulses, every other one weaker so it rattles, breath leaking through, shaped by a mouth that opens and shuts
function throat(d, r, { from = 0, len, pitch, mouth, rasp = 0.5, breath = 0.4, size = 1, vol = 1, attack = 0.12, wet = 0 }) {
  const a = new Res(5), b = new Res(7), c = new Res(8), e = new Res(1.2), n = len * RATE | 0, o = from * RATE | 0; let ph = 0, jit = 1, alt = 1, odd = 0, wob = 0, gur = 0, m = 0, hz = 0, sh = 0, sg = 0;
  for (let i = 0; i < n && o + i < d.length; i++) {
    const u = i / n; if (!(i & 15)) { if (!(i & 31)) wob += (r() - 0.5 - wob) * 0.12; m = mouth(u); sg = (vol * min(1, u / attack) * pow(1 - u, 0.8) - sh) / 16; hz = pitch(u) * (1 + wob * 0.5) / RATE; } ph += hz * jit; if (ph >= 1) { ph -= 1; jit = 1 + (r() - 0.5) * 0.22 * rasp; odd ^= 1; alt = odd ? 1 : 1 - rasp * (0.4 + r() * 0.5); gur = r() < wet ? 0 : 1; }
    const p = ph < 0.55 ? sin(ph / 0.55 * PI) ** 2 : 0, w = r() * 2 - 1, src = ((p - 0.27) * alt + (ph > 0.55 && ph < 0.6 ? -0.9 * alt : 0) + w * breath * (0.25 + p)) * (0.35 + 0.65 * gur);
    const y = a.run(src, (300 + 480 * m) / size) * 1.1 + b.run(src, (850 + 520 * m) / size) * 0.8 + c.run(src, 2500 / size) * 0.35 + e.run(w, 3200) * breath * 0.12; d[o + i] += y * (sh += sg);
  } return d;
}
// Something struck: a click and a handful of tones that die at their own speed. Wood and bone are short and dull, iron rings
function knock(d, r, t, vol, tones, snap = 0.5, dark = 2500) { const o = t * RATE | 0, f = new Res(0.9); for (const [hz, a, tau] of tones) { const w = TAU * hz * (0.95 + r() * 0.1) / RATE, k = exp(-1 / (tau * RATE)); let e = a * vol, p = 0; for (let i = o; i < d.length && e > 1e-4; i++) { d[i] += sin(p) * e; p += w; e *= k; } } let e = snap * vol; for (let i = o; i < d.length && e > 1e-3; i++) { d[i] += f.run(r() * 2 - 1, dark) * e * 1.6; e *= 0.9925; } }
function air(d, r, t, len, vol, hz, q = 0.8, shape = u => pow(1 - u, 2)) { const o = t * RATE | 0, n = len * RATE | 0, f = new Res(q); for (let i = 0; i < n && o + i < d.length; i++) { const u = i / n; if (!(i & 15)) f.want = typeof hz === 'number' ? hz : hz(u); d[o + i] += f.run(r() * 2 - 1, f.want) * vol * shape(u) * min(1, i / 40); } }
function thud(d, t, vol, f0, f1, tau, hard = 1.5) { const o = t * RATE | 0, k = exp(-1 / (tau * RATE)); let e = 1, p = 0; for (let i = o; i < d.length && e > 1e-3; i++) { p += TAU * (f1 + (f0 - f1) * e * e) / RATE; d[i] += tanh(sin(p) * hard) * e * vol * min(1, (i - o) / 30); e *= k; } }
const BONE = (r, k = 1) => [[620 * k, 0.5, 0.011], [1180 * k, 0.4, 0.007], [2050 * k, 0.25, 0.004]], WOOD = k => [[170 * k, 0.8, 0.035], [410 * k, 0.5, 0.02], [930 * k, 0.25, 0.009]], IRON = k => [[96 * k, 0.6, 0.3], [233 * k, 0.4, 0.22], [517 * k, 0.28, 0.13], [1130 * k, 0.14, 0.06]];
const splinter = (d, r, t, len, n, vol, k = 1) => { for (let i = 0; i < n; i++) { const u = r() ** 1.6; knock(d, r, t + u * len, vol * (1 - u * 0.7) * (0.4 + r() * 0.6), BONE(r, k * (0.7 + r() * 0.8)), 0.9, 1800 + r() * 1800); } };
// slow notes that rub against each other, for dread
function strings(d, r, t, len, vol, notes, cut, shape) { const o = t * RATE | 0, n = len * RATE | 0; for (const hz of notes) for (const det of [0.994, 1.005]) { let ph = r(), lp = 0, lq = 0, wob = 0, w = 0, k = 0, g = shape(0) * vol, dg = 0; for (let i = 0; i < n && o + i < d.length; i++) { if (!(i & 63)) { const u = i / n; wob += (r() - 0.5 - wob) * 0.05; w = hz * det * (1 + wob * 0.02) / RATE; k = 1 - exp(-TAU * cut(u) / RATE); dg = (shape(min(1, u + 64 / n)) * vol - g) / 64; } g += dg; ph += w; if (ph > 1) ph -= 1; lp += (ph * 2 - 1 - lp) * k; lq += (lp - lq) * k; d[o + i] += lq * g; } } }
const swell = p => u => u < p ? (u / p) ** 2 : pow((1 - u) / (1 - p), 1.5);

const KIT = {
  // the dead
  groan: [5, (r, k) => { const len = 1 + r() * 0.8, f = 62 + r() * 34, g = [0.2, 0.7, 0.45][k % 3]; return done(throat(make(len + 0.05), r, { len, pitch: u => f * at(u, 0, 0.9, 0.35, 1.22, 1, 0.72), mouth: u => at(u, 0, 0.1, 0.45, g, 1, 0.05), rasp: 0.85, breath: 0.5, wet: 0.12, attack: 0.2 }), 0.8, 2.2); }],
  snarl: [4, r => { const len = 0.55 + r() * 0.2, f = 105 + r() * 45; return done(throat(make(len + 0.05), r, { len, pitch: u => f * at(u, 0, 0.7, 0.3, 1.5, 1, 0.9), mouth: u => at(u, 0, 0.3, 0.3, 1, 1, 0.5), rasp: 1, breath: 0.8, wet: 0.2, attack: 0.06 }), 0.9, 3.6); }],
  gasp: [4, r => { const len = 0.75 + r() * 0.3, f = 128 + r() * 40, d = make(len + 0.3); throat(d, r, { len, pitch: u => f * at(u, 0, 1.15, 0.25, 1, 1, 0.42), mouth: u => at(u, 0, 0.9, 0.5, 0.5, 1, 0), rasp: 0.9, breath: 0.9, wet: 0.35, attack: 0.03 }); thud(d, len * 0.55, 0.35, 95, 48, 0.05); splinter(d, r, len * 0.5, 0.35, 9, 0.3); return done(d, 0.85, 2.4); }],
  shriek: [3, r => { const len = 0.8 + r() * 0.2, f = 330 + r() * 90, d = make(len + 0.05); throat(d, r, { len, pitch: u => f * at(u, 0, 0.7, 0.2, 1.35, 0.7, 1.2, 1, 0.6), mouth: u => at(u, 0, 0.4, 0.2, 1, 1, 0.6), rasp: 1, breath: 1.1, size: 0.9, wet: 0.1, attack: 0.05 }); throat(d, r, { len, pitch: u => f * 0.27 * at(u, 0, 0.8, 1, 0.8), mouth: () => 0.6, rasp: 1, breath: 0.2, vol: 0.7 }); return done(d, 0.8, 3); }],
  brute: [3, r => { const len = 1.5 + r() * 0.4, f = 40 + r() * 10; return done(throat(make(len + 0.05), r, { len, pitch: u => f * at(u, 0, 0.8, 0.3, 1.3, 1, 0.8), mouth: u => at(u, 0, 0.1, 0.4, 0.8, 1, 0.1), rasp: 0.9, breath: 0.45, size: 1.45, wet: 0.1, attack: 0.15 }), 0.95, 3); }],
  bones: [4, r => { const d = make(0.55); thud(d, 0, 0.45, 120, 55, 0.04); splinter(d, r, 0, 0.42, 15, 0.6); air(d, r, 0, 0.3, 0.12, 700); return done(d, 0.75, 1.4); }],
  gear: [3, r => { const d = make(0.32), k = 3 + r(); knock(d, r, 0, 0.5, IRON(k), 0.5, 3000); for (let i = 0; i < 7; i++) knock(d, r, 0.02 + i * (0.026 + r() * 0.012), 0.22, [[1900 + r() * 900, 0.3, 0.004]], 0.9, 3600); return done(d, 0.6, 1.4); }],
  wreck: [2, r => { const d = make(0.6); for (let i = 0; i < 6; i++) knock(d, r, i * i * 0.014, 0.6 / (1 + i * 0.4), IRON(2.4 + r() * 2.5), 0.8, 2600); air(d, r, 0, 0.2, 0.4, 1500); return done(d, 0.75, 1.6); }],
  // what your bullets do
  hit: [4, r => { const d = make(0.1); thud(d, 0, 0.7, 210, 85, 0.014, 2); air(d, r, 0, 0.045, 0.9, 1500 + r() * 700, 0.7); return done(d, 0.6, 1.5, 0.02); }],
  head: [3, r => { const d = make(0.26); thud(d, 0, 0.8, 260, 70, 0.022, 2.4); knock(d, r, 0, 0.9, BONE(r, 0.9), 1, 2300); splinter(d, r, 0.008, 0.09, 6, 0.55, 1.2); air(d, r, 0.015, 0.16, 0.4, u => 1300 - 800 * u, 1.4); return done(d, 0.85, 2); }],
  kill: [3, r => { const d = make(0.3); thud(d, 0, 0.6, 190, 62, 0.045, 2.6); air(d, r, 0, 0.12, 1.3, 850, 0.8); knock(d, r, 0, 0.6, WOOD(1.5), 0.8, 1300); splinter(d, r, 0.01, 0.14, 6, 0.6, 0.7); return done(d, 0.75, 1.7); }],
  slice: [2, r => { const d = make(0.3); air(d, r, 0, 0.09, 1, u => 3800 - 2600 * u, 1.2); air(d, r, 0.03, 0.2, 0.7, u => 900 - 600 * u, 1.6); thud(d, 0.02, 0.6, 150, 60, 0.03); return done(d, 0.8, 1.6); }],
  // timber and iron
  crack: [3, r => { const d = make(0.5); knock(d, r, 0, 1, WOOD(1 + r() * 0.3), 1.3, 1500); splinter(d, r, 0.01, 0.3, 12, 0.5, 0.6); return done(d, 0.85, 1.7); }],
  hammer: [3, r => { const d = make(0.3); knock(d, r, 0, 1, WOOD(1.25 + r() * 0.2), 0.8, 2100); knock(d, r, 0.002, 0.25, [[2700, 0.4, 0.012]], 0.2, 4000); return done(d, 0.8, 1.6); }],
  door: [1, r => { const d = make(1.9); knock(d, r, 0, 0.9, IRON(1), 0.7, 900); air(d, r, 0.1, 1.45, 1.7, u => 480 + 190 * sin(u * 40) * r(), 1.5, u => 0.6 + 0.4 * sin(u * 70) * (1 - u)); for (let i = 0; i < 26; i++) knock(d, r, 0.12 + i * 0.052, 0.18 + r() * 0.18, WOOD(0.6 + r() * 0.5), 0.6, 700); thud(d, 1.5, 0.8, 110, 36, 0.12, 2.4); knock(d, r, 1.5, 0.9, IRON(2), 1.2, 1100); return done(d, 0.95, 1.7, 0.2); }],
  buy: [1, r => { const d = make(0.55); knock(d, r, 0, 0.7, IRON(4.2), 0.9, 2600); thud(d, 0.004, 0.6, 170, 70, 0.03); knock(d, r, 0.13, 0.55, IRON(5.6), 1, 3300); knock(d, r, 0.2, 0.9, WOOD(0.8), 0.7, 1300); return done(d, 0.75, 1.5); }],
  dry: [1, r => { const d = make(0.08); knock(d, r, 0, 0.8, [[2300, 0.4, 0.004], [900, 0.3, 0.006]], 0.9, 3300); return done(d, 0.4, 1.2, 0.02); }],
  step: [5, r => { const d = make(0.17); thud(d, 0, 0.55, 110, 60, 0.018); air(d, r, 0, 0.05, 0.4, 500 + r() * 200, 0.7); air(d, r, 0.03, 0.1, 0.22, 1900 + r() * 900, 0.8, u => sin(u * PI) * (0.5 + r() * 0.5)); return done(d, 0.5, 1.3); }],
  land: [2, r => { const d = make(0.35); thud(d, 0, 1, 105, 45, 0.045); air(d, r, 0, 0.22, 0.5, 750, 0.6); return done(d, 0.7, 1.5); }],
  // dragons and what they throw
  roar: [4, (r, k) => { const len = 1.7 + r() * 0.6, f = 46 + r() * 16, d = make(len + 0.4); throat(d, r, { len, pitch: u => f * at(u, 0, 0.8, 0.25, 1.75, 0.6, 1.4, 1, 0.6), mouth: u => at(u, 0, 0.1, 0.3, 1, 0.65, 0.8, 1, 0), rasp: 1, breath: 1, size: 1.7, attack: 0.1 }); throat(d, r, { len, pitch: u => f * 3.1 * at(u, 0, 0.6, 0.3, 1.2 + k * 0.08, 1, 0.5), mouth: u => at(u, 0, 0.3, 0.3, 1, 1, 0.2), rasp: 0.9, breath: 0.5, size: 1.25, vol: 0.55 }); air(d, r, 0, len, 0.35, u => 500 + 500 * sin(u * PI), 0.7, u => sin(u * PI)); return done(d, 0.95, 3.4, 0.35); }],
  boom: [3, r => { const d = make(1.7); thud(d, 0, 0.9, 130, 30, 0.17, 2.6); air(d, r, 0, 1.6, 2, u => 1500 * pow(1 - u, 3) + 150, 0.6, u => pow(1 - u, 3)); for (let i = 0; i < 12; i++) knock(d, r, 0.12 + r() * 0.9, 0.12, WOOD(0.7 + r()), 1, 700 + r() * 900); return done(d, 0.95, 2.2, 0.3); }],
  thunder: [2, r => { const d = make(2.4); air(d, r, 0, 0.12, 1.6, 2600, 0.5); air(d, r, 0.03, 0.3, 1.2, 1200, 0.5); let e = 0; const f = new Res(0.7); for (let i = 0; i < d.length; i++) { const u = i / d.length; if (!(i % 900)) e += (r() - e) * 0.6; d[i] += f.run(r() * 2 - 1, 420 - 270 * u) * 3.4 * e * pow(1 - u, 1.6); } thud(d, 0, 1, 85, 28, 0.25); return done(d, 0.95, 2.3, 0.4); }],
  whoosh: [2, r => { const d = make(0.8); air(d, r, 0, 0.75, 1, u => 300 + 600 * sin(u * PI), 1, u => sin(u * PI) ** 1.5 * (0.7 + 0.3 * r())); return done(d, 0.6, 1.4); }],
  // the air fizzes and hums before lightning
  warn: [1, r => { const d = make(1.1); let p = 0; for (let i = 0; i < d.length; i++) { const u = i / d.length; p += TAU * (52 + 45 * u) / RATE; d[i] = tanh(sin(p) * 3) * 0.12 * u; } for (let i = 0; i < 60; i++) { const u = pow(r(), 0.6); air(d, r, u, 0.014, 2.2 * u, 2800 + r() * 2500, 1.5); } return done(d, 0.6, 1.5, 0.05); }],
  zap: [2, r => { const d = make(0.6); for (let i = 0; i < 26; i++) air(d, r, pow(r(), 2) * 0.4, 0.02, 1.1, 1800 + r() * 3500, 0.9); thud(d, 0, 0.8, 130, 42, 0.09); return done(d, 0.85, 1.9); }],
  // you
  hurt: [3, r => { const d = make(0.42); thud(d, 0, 1.1, 140, 48, 0.06, 2.4); air(d, r, 0, 0.14, 0.7, 900, 0.8); throat(d, r, { from: 0.03, len: 0.32, pitch: u => 135 - 45 * u, mouth: u => 0.7 - 0.5 * u, rasp: 0.5, breath: 0.6, vol: 0.45, attack: 0.05 }); return done(d, 0.85, 1.8); }],
  heart: [1, r => { const d = make(0.55); thud(d, 0, 1, 62, 38, 0.06); thud(d, 0.2, 0.7, 56, 35, 0.06); air(d, r, 0, 0.05, 0.05, 200); return done(d, 0.8, 1.3); }],
  down: [1, r => { const d = make(3); thud(d, 0, 1.2, 110, 26, 0.35, 2); strings(d, r, 0, 3, 0.5, [55, 58.3, 82.4, 87.3], u => 700 - 550 * u, swell(0.1)); return done(d, 0.85, 1.8, 0.6); }],
  breath: [1, r => { const d = make(1.1); air(d, r, 0, 0.8, 1, u => 700 + 900 * u, 1.3, u => sin(min(1, u * 1.1) * PI) ** 2); thud(d, 0.72, 0.6, 62, 40, 0.07); return done(d, 0.5, 1.2); }],
  // what you earn
  perk: [1, r => { const d = make(2.2); knock(d, r, 0, 0.5, [[1450, 0.4, 0.05], [2210, 0.3, 0.04]], 0.6, 3500); air(d, r, 0.05, 0.4, 0.4, 2600, 0.8); strings(d, r, 0.1, 2, 0.5, [73.4, 110, 146.8, 155.6], u => 200 + 1000 * u * (1 - u) * 4, swell(0.35)); thud(d, 0.12, 0.9, 88, 40, 0.16); return done(d, 0.75, 1.5, 0.5); }],
  power: [1, r => { const d = make(2.6); knock(d, r, 0, 1, IRON(1.6), 1, 1500); thud(d, 0, 1, 95, 30, 0.3); strings(d, r, 0, 2.5, 0.5, [55, 73.4, 82.4, 110], u => 250 + 1600 * u * (1 - u), swell(0.25)); air(d, r, 0, 1.8, 0.3, u => 3000 - 2400 * u, 1); return done(d, 0.85, 1.7, 0.6); }],
};
export const TAKES = Object.fromEntries(Object.entries(KIT).map(([k, v]) => [k, v[0]]));
export const grit = (name, i) => KIT[name][1](dice(i * 7919 + name.length * 104729 + name.charCodeAt(0) * 31 + name.charCodeAt(1)), i);
// for pieces.js
export { dice, make, at, Res, done, throat, knock, air, thud, splinter, BONE, WOOD, IRON, swell };
