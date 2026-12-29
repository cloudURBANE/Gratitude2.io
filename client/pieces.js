// The longer sounds, written sample by sample like those in grit.js: the mystery box, the music of the match, the wonder weapons, and the air of each map.
// Each one is a generator that hands back control every few milliseconds of work, so audio.js can write it between two frames. It returns one channel, or [left, right].
import { RATE, dice, make, at, Res, done, throat, knock, air, thud, splinter, WOOD, IRON, swell } from './grit.js';
const { sin, cos, exp, tanh, abs, max, min, PI, pow, sqrt } = Math, TAU = 2 * PI, hz = n => 440 * 2 ** ((n - 69) / 12);
// When the box shows another gun, in seconds. client/box.js can hand in its own list through audio.js swaps(), as long as that happens before the tune is written.
let SWAPS = Array.from({ length: 15 }, (_, i) => +(0.5 + 3.1 * (1.13 ** i - 1) / (1.13 ** 14 - 1)).toFixed(3));
export const setSwaps = a => { if (a?.length) SWAPS = a; }, swapsNow = () => SWAPS;

// ---- instruments
// One partial of something struck, dying at its own speed. In tune to the cent: the pitch is never rolled
function ring(d, t, f, vol, tau) { if (f > RATE * 0.46) return; const o = t * RATE | 0, k = exp(-1 / (tau * RATE)), w = TAU * f / RATE, c = 2 * k * cos(w), kk = k * k, n = min(d.length, o + tau * 7.5 * RATE | 0); let a = 0, b = -vol * sin(w) / k; for (let i = o; i < n; i++) { const y = c * a - kk * b; b = a; a = y; d[i] += y; } }
// A steel tine of a music box, two teeth a hair apart, the plectrum's tick first. dull 0 bright to 1 worn
function tine(d, r, t, note, vol, long = 1, dull = 0.3) { const f = hz(note), l = long * pow(440 / f, 0.35); for (const c of [-3.5, 3.5]) { const g = f * 2 ** (c / 1200); ring(d, t, g, vol * 0.5, 0.42 * l); ring(d, t, g * 2.004, vol * 0.13, 0.2 * l); } ring(d, t, f * 6.27, vol * 0.16 * (1 - dull), 0.045); ring(d, t, f * 3.01, vol * 0.05, 0.12); knock(d, r, t, vol * 0.13, [[2100, 0.4, 0.003]], 0.6, 3800); }
// A big bell: hum, prime, a minor third, fifth, nominal and up. note is what you would sing
const toll = (d, t, note, vol, tau = 1.6) => { const f = hz(note); for (const [m, a, k] of [[0.5, 0.6, 1.3], [1, 1, 1], [1.189, 0.55, 0.75], [1.5, 0.3, 0.55], [2, 0.75, 0.6], [2.51, 0.24, 0.3], [2.99, 0.2, 0.25], [4.02, 0.14, 0.16], [5.4, 0.07, 0.09]]) ring(d, t, f * m, a * vol, tau * k); };
// Bowed strings, or brass when it is pushed: a few players on each note, none quite together, each drifting, darker when soft. env runs 0 to 1 over the note
function* play(d, r, t, len, notes, vol, { cut = 900, env = swell(0.3), n = 3, spread = 5, drive = 0, trem = 0, vib = 4, slide = 0 } = {}) {
  for (const note of notes) for (let v = 0; v < n; v++) {
    const f = hz(note) * 2 ** ((n > 1 ? (v / (n - 1) * 2 - 1) * spread : 0) / 1200), late = r() * 0.03, o = (t + late) * RATE | 0, m = min(d.length - o, len * RATE | 0), vr = 4.6 + r() * 1.3, vp = r() * 6, tp = r() * 6; let ph = r(), lp = 0, lq = 0, w = f / RATE, k = 0.1, g = 0, dg = 0, wob = 0;
    for (let i = 0; i < m; i++) {
      if (!(i & 63)) { const u = i / m, e = env(u), s = i / RATE; wob += (r() - 0.5 - wob) * 0.04; w = f * (1 + wob * 0.006) * 2 ** ((vib * sin(TAU * vr * s + vp) * min(1, s * 1.5) + slide * (1 - min(1, s * 9))) / 1200) / RATE; k = 1 - exp(-TAU * (90 + (typeof cut === 'function' ? cut(u) : cut) * (0.35 + 0.65 * e)) / RATE); const to = e * vol * (1 + wob * 0.25) * (trem ? 0.62 + 0.38 * sin(TAU * trem * s + tp) : 1); dg = (to - g) / 64; }
      g += dg; ph += w; if (ph >= 1) ph -= 1; let y = ph * 2 - 1; if (ph < w) { const q = ph / w; y -= q + q - q * q - 1; } else if (ph > 1 - w) { const q = (ph - 1) / w; y -= q * q + q + q + 1; }
      lp += (y - lp) * k; lq += (lp - lq) * k; d[o + i] += (drive ? tanh(lq * drive) : lq) * g;
    } yield;
  }
}
// Men's voices on a dark vowel
function* choir(d, r, t, len, notes, vol, env = swell(0.35), f1 = 520, f2 = 900) { const c = make(len + 0.05); yield* play(c, r, 0, len, notes, 1, { cut: 3200, env, n: 4, spread: 11, vib: 14 }); const a = new Res(5), b = new Res(7), e = new Res(8), o = t * RATE | 0; for (let i = 0; i < c.length && o + i < d.length; i++) { const x = c[i]; d[o + i] += (a.run(x, f1) * 1.3 + b.run(x, f2) * 0.8 + e.run(x, 2500) * 0.14) * vol; if (!(i % 20000)) yield; } yield; }
const drum = (d, r, t, vol, f = 74) => { thud(d, t, vol, f * 1.7, f * 0.62, 0.2, 1.7); air(d, r, t, 0.09, vol * 0.8, 420, 0.7); ring(d, t, f * 1.5, vol * 0.2, 0.3); };
// A stone hall around it: four delays feeding each other, a different pair to each ear. Gives [left, right]
function* hall(d, wet = 0.3, decay = 2.2, damp = 3000, pre = 0.018) {
  const N = [1187, 1439, 1693, 2011], L = N.map(n => new Float32Array(n)), P = [0, 0, 0, 0], Z = [0, 0, 0, 0], G = N.map(n => pow(10, -3 * n / RATE / decay)), k = 1 - exp(-TAU * damp / RATE), a = new Float32Array(d.length), b = new Float32Array(d.length), q = pre * RATE | 0;
  for (let i = 0; i < d.length; i++) { const x = i >= q ? d[i - q] : 0, y0 = L[0][P[0]], y1 = L[1][P[1]], y2 = L[2][P[2]], y3 = L[3][P[3]], s = (y0 + y1 + y2 + y3) * 0.5; a[i] = d[i] + (y0 + y2 - y3 * 0.6) * wet; b[i] = d[i] + (y1 + y3 - y2 * 0.6) * wet; const Y = [y0, y1, y2, y3]; for (let j = 0; j < 4; j++) { Z[j] += ((Y[j] - s) * G[j] - Z[j]) * k; L[j][P[j]] = x + Z[j]; if (++P[j] === N[j]) P[j] = 0; } if (!(i % 8000)) yield; }
  return [a, b];
}
const mono = ([a, b]) => { for (let i = 0; i < a.length; i++) a[i] = (a[i] + b[i]) * 0.5; return a; };
// Level and edges of a finished piece, both ears by the same amount
function* out(c, peak = 0.9, drive = 1.2, fade = 0.4) { const L = Array.isArray(c) ? c : [c]; let hi = 0; for (const d of L) { let lp = 0; for (let i = 0; i < d.length; i++) { lp += (d[i] - lp) * 0.0062; d[i] -= lp; hi = max(hi, abs(d[i])); if (!(i % 40000)) yield; } } const g = drive / (hi || 1), m = peak / tanh(drive), n = fade * RATE | 0; for (const d of L) for (let i = 0; i < d.length; i++) { d[i] = tanh(d[i] * g) * m * min(1, (d.length - i) / n); if (!(i % 40000)) yield; } return c; }
// Read a buffer at a changing speed: worn clockwork
function bent(d, rate, len) { const o = make(len); let p = 0; for (let i = 0; i < o.length && p < d.length - 2; i++) { const j = p | 0, f = p - j; o[i] = d[j] + (d[j + 1] - d[j]) * f; p += rate(i / RATE); } return o; }
// A loop: x seconds of tail are folded into the start. tones is added after, on whole numbers of turns, so nothing jumps
function* loop(d, len, tones = [], peak = 0.7) { const n = len * RATE | 0, x = d.length - n, o = d.slice(0, n); for (let i = 0; i < x; i++) { const u = i / x; o[i] = d[i] * sqrt(u) + d[n + i] * sqrt(1 - u); } for (const [f, a] of tones) { const w = TAU * Math.round(f * len) / n; for (let i = 0; i < n; i++) { o[i] += sin(w * i) * a; if (!(i % 60000)) yield; } } let m = 0; for (const v of o) m = max(m, abs(v)); return o.map(v => v * peak / m); }
const tick = (d, r, t, vol, k = 1) => { knock(d, r, t, vol, [[1750 * k, 0.5, 0.005], [3100 * k, 0.4, 0.003], [640 * k, 0.4, 0.009]], 0.8, 3000); knock(d, r, t + 0.028, vol * 0.35, [[1300 * k, 0.4, 0.004]], 0.5, 2400); };

// ---- the box. Its tune, in D minor with the flat second leaning on it: it circles, climbs once, and runs down onto a note that wants to go home
const TUNE = [74, 81, 77, 75, 82, 79, 74, 81, 77, 73, 79, 76, 74, 82, 81, 77, 75, 79, 76, 70, 73], BASS = [50, 51, 50, 45, 46, 51, 45];
function lineFor(d, r, times, vol, dull) { const n = times.length; times.forEach((t, i) => { const j = TUNE.length - n + i, k = ((j % TUNE.length) + TUNE.length) % TUNE.length; tine(d, r, t, TUNE[k], vol * (0.8 + 0.3 * (k % 3 === 0)), 0.42 + 0.6 * i / n, dull); if (k % 3 === 0) tine(d, r, t + 0.012, BASS[k / 3], vol * 0.5, 0.6, 0.7); }); }

const KIT = {
  // lid thrown, lock snaps, and the works run down: every swap of the gun is one tooth of the wheel and one note
  box: [1, function* (r) {
    const S = SWAPS, end = S.at(-1), m = make(end + 1.5), d = make(end + 1.5); lineFor(m, r, S.slice(0, -1), 0.5, 0.35); yield; const w = bent(m, t => 1 + 0.0022 * sin(t * 4.1) + 0.0012 * sin(t * 13), end + 1.5); for (let i = 0; i < d.length; i++) d[i] = w[i]; yield;
    const e = u => min(1, u * 5) * (0.45 + 0.55 * u) * min(1, max(0, (0.93 - u) * 12)), len = end + 0.3; yield* play(d, r, 0.1, len, [38, 45], 0.055, { cut: u => 260 + 420 * u, env: e, n: 2 }); yield* play(d, r, 0.1, len, [50, 51], 0.022, { cut: u => 300 + 900 * u, env: u => e(u) * u, n: 2, trem: 6 });
    for (const [i, t] of S.entries()) { tick(d, r, t, 0.5 + 0.3 * i / S.length, 1 - 0.25 * i / S.length); thud(d, t, 0.1 + 0.16 * i / S.length, 150, 80, 0.02); } tick(d, r, end, 0.6, 0.6); thud(d, end, 0.5, 130, 55, 0.05);
    const c = yield* hall(d, 0.15, 1.2, 3600), D = make(0.9); knock(D, r, 0, 1, IRON(3.1), 1.2, 2600); thud(D, 0, 0.8, 150, 62, 0.04); knock(D, r, 0.05, 1, WOOD(0.72), 1, 900); for (let i = 0; i < 9; i++) knock(D, r, 0.06 + i * 0.021, 0.22, WOOD(1.2 + r() * 0.5), 0.5, 800); knock(D, r, 0.27, 0.9, WOOD(0.55), 0.8, 700); thud(D, 0.27, 0.7, 110, 48, 0.05); done(D, 1, 1.2, 0.2);
    for (const q of c) for (let i = 0; i < D.length; i++) q[i] += D[i] * 1.1; return yield* out(c, 0.9, 1, 0.5);
  }],
  // home: the note resolves, warm and short
  boxWin: [1, function* (r) {
    const d = make(3.6); thud(d, 0, 0.6, 120, 48, 0.08); toll(d, 0, 50, 0.3, 0.9); [62, 65, 69, 74, 77, 81].forEach((n, i) => tine(d, r, 0.02 + i * 0.055, n, 0.42, 1.8, 0.2)); tine(d, r, 0.62, 86, 0.3, 1.6, 0.1); yield;
    yield* play(d, r, 0, 3.2, [38, 45, 50, 57, 65], 0.075, { cut: 1500, env: swell(0.12), n: 3 }); yield* choir(d, r, 0.03, 3, [50, 57, 62], 0.13, swell(0.2)); return yield* out(yield* hall(d, 0.22, 1.9), 0.9, 1, 0.9);
  }],
  // a wonder weapon: B flat minor thrown against D minor, brass, voices and a great bell
  boxWonder: [1, function* (r) {
    const d = make(7), h = 1.15, up = p => u => min(1, u / p) * pow(1 - u, 1.1); drum(d, r, 0, 1.7, 62); drum(d, r, h, 2, 58); drum(d, r, h - 0.17, 0.45, 66); toll(d, 0, 46, 0.35, 1.4); toll(d, h, 50, 0.5, 2.4); toll(d, h, 38, 0.4, 2.6); yield;
    yield* play(d, r, 0, 1.35, [34, 41, 46, 53, 58, 61], 0.26, { cut: 2300, env: up(0.06), n: 3, drive: 2.2, slide: -70, vib: 2 }); yield* play(d, r, h, 4.6, [38, 45, 50, 57, 62, 65], 0.26, { cut: u => 3000 - 2000 * u, env: up(0.02), n: 3, drive: 2.2, slide: -60, vib: 2 });
    yield* choir(d, r, 0, 1.4, [58, 61, 65], 0.32, up(0.15)); yield* choir(d, r, h, 4.9, [50, 57, 62, 65, 69], 0.36, swell(0.12), 620, 1040); yield* play(d, r, h, 4.6, [26, 38], 0.3, { cut: 260, env: swell(0.08), n: 2 });
    [74, 77, 81, 86, 89, 93].forEach((n, i) => tine(d, r, h + 0.12 + i * 0.11, n, 0.26, 2.2, 0.1)); [81, 77, 74].forEach((n, i) => tine(d, r, h + 1.5 + i * 0.42, n, 0.3, 2.4, 0.2)); return yield* out(yield* hall(d, 0.28, 2.8, 3400), 0.95, 1.15, 1.6);
  }],
  // ten seconds to make up your mind. The notes go first, then the strings, and at the end only the clock is left
  boxBed: [1, function* (r) {
    const d = make(10); yield* play(d, r, 0.9, 7.6, [38, 45], 0.2, { cut: u => 520 - 260 * u, env: u => min(1, u * 5) * pow(1 - u, 0.8), n: 3 }); yield* play(d, r, 0.9, 4.6, [57, 62], 0.06, { cut: 900, env: swell(0.3), n: 2 });
    [[1.5, 74], [2.0, 77], [2.5, 81], [3.5, 79], [4.0, 76], [5.0, 74], [6.0, 70], [7.5, 69]].forEach(([t, n], i) => tine(d, r, t, n - 0.02 * i, 0.3 - i * 0.022, 1.7, 0.3 + i * 0.06)); for (let i = 0; i < 18; i++) tick(d, r, 1 + i * 0.5, 0.1 + 0.012 * i, i & 1 ? 0.82 : 0.95); for (let i = 0; i < 4; i++) tick(d, r, 8.25 + i * 0.5, 0.2, 0.9); yield; return yield* out(yield* hall(d, 0.24, 1.8), 0.6, 1, 0.12);
  }],
  boxShut: [1, function* (r) { const d = make(1.6); air(d, r, 0, 0.09, 0.5, u => 400 + 500 * u, 0.9, u => u * u); knock(d, r, 0.09, 1, WOOD(0.5), 1.2, 700); thud(d, 0.09, 1.1, 125, 40, 0.09, 2.2); knock(d, r, 0.13, 0.7, IRON(2.7), 0.9, 2300); knock(d, r, 0.2, 0.35, IRON(4), 0.8, 3000); for (let i = 0; i < 6; i++) knock(d, r, 0.12 + i * 0.03, 0.2 / (1 + i), WOOD(0.9), 0.5, 700); return yield* out(mono(yield* hall(d, 0.2, 1, 2200, 0.01)), 0.9, 1.7, 0.4); }],
  // it goes, in step with CUES in client/box.js: the works lose their spring and the lid cuts them off at 0.85 s, it groans, it is torn loose with a rush of air at 1.75, and at 2.95 it comes down a long way off
  boxLeave: [1, function* (r) {
    const m = make(3), d = make(5.4); [73, 76, 79, 82, 81, 77, 74, 73, 70, 69].forEach((n, i) => tine(m, r, i * 0.12, n, 0.5, 1.2, 0.3)); yield; const w = bent(m, t => t < 0.1 ? 1 : max(0.16, 1 - 1.15 * (t - 0.1)), 1.15); for (let i = 0; i < w.length; i++) d[i] = w[i] * min(1, (w.length - i) / 7000); knock(d, r, 0.85, 1.1, WOOD(0.6), 1, 800); thud(d, 0.85, 0.8, 120, 45, 0.06); splinter(d, r, 0.86, 0.18, 6, 0.4, 1.6); knock(d, r, 0.87, 0.6, [[415, 0.6, 0.12], [622, 0.5, 0.1], [987, 0.4, 0.07]], 0.9, 3000); yield;
    throat(d, r, { from: 0.35, len: 1.75, pitch: u => 44 * at(u, 0, 1.2, 0.3, 1.35, 1, 0.55), mouth: u => at(u, 0, 0.1, 0.35, 0.75, 1, 0.05), rasp: 0.9, breath: 0.5, size: 1.7, wet: 0.08, vol: 0.9, attack: 0.25 }); yield; air(d, r, 0.85, 0.95, 1.3, u => 260 + 1300 * u * u, 0.9, u => u * u * (u > 0.94 ? (1 - u) / 0.06 : 1)); thud(d, 1.75, 1.2, 105, 36, 0.13, 2.2); splinter(d, r, 1.75, 0.3, 9, 0.5, 0.6); air(d, r, 1.75, 0.8, 1.2, u => 1500 - 1100 * u, 0.8, u => pow(1 - u, 2)); yield;
    const f = make(1.2); thud(f, 0, 1, 80, 30, 0.2, 2); knock(f, r, 0, 0.8, WOOD(0.45), 0.8, 420); knock(f, r, 0.03, 0.5, IRON(1.4), 0.5, 600); knock(f, r, 0.36, 0.4, WOOD(0.5), 0.5, 380); thud(f, 0.36, 0.35, 75, 34, 0.09); const l = new Res(0.7), o = 2.95 * RATE | 0; for (let i = 0; i < f.length; i++) { l.run(f[i], 520); d[o + i] += l.lo * 0.3; } return yield* out(yield* hall(d, 0.26, 2.4, 2200, 0.03), 0.9, 1.2, 0.9);
  }],

  // ---- the match
  // a round begins: the basses gather, horns lean from the flat second to the root, the drum and the bell fall together
  round: [1, function* (r) {
    const d = make(7); yield* play(d, r, 0, 3, [26, 38, 45], 0.26, { cut: u => 220 + 900 * u * u, env: u => pow(u, 1.6) * min(1, (1 - u) * 14), n: 3 }); yield* play(d, r, 0.7, 2.25, [62, 63, 69], 0.07, { cut: 2600, env: u => u * u * min(1, (1 - u) * 14), n: 3, trem: 11 });
    const h = u => min(1, u / 0.12) * min(1, (1 - u) / 0.16); for (const [t, l, n] of [[0.9, 0.95, 69], [1.8, 0.5, 70], [2.25, 0.7, 63]]) yield* play(d, r, t, l, [n, n - 12], 0.26, { cut: 1700, env: h, n: 2, drive: 1.6, slide: -40, vib: 3 }); air(d, r, 1.2, 1.7, 0.35, u => 300 + 900 * u * u, 1.1, u => u ** 3);
    drum(d, r, 2.9, 2.1, 60); drum(d, r, 2.68, 0.9, 70); toll(d, 2.9, 50, 0.6, 1.5); toll(d, 2.9, 38, 0.4, 1.7); yield; yield* play(d, r, 2.88, 3.3, [38, 45, 50, 57, 62, 65], 0.24, { cut: u => 3000 - 2300 * u, env: u => min(1, u * 40) * pow(1 - u, 2.6), n: 3, drive: 2, slide: -60 }); yield* choir(d, r, 2.95, 3.4, [50, 57, 62], 0.15, swell(0.2)); return yield* out(yield* hall(d, 0.2, 2.4), 0.95, 1.1, 1.3);
  }],
  // it is quiet again: three slow bells, and low strings that find an open fifth
  clear: [1, function* (r) {
    const d = make(6.4); [[0, 62, 0.8], [1.2, 58, 0.72], [2.4, 50, 1]].forEach(([t, n, v]) => { toll(d, t, n, v, 1.8); tine(d, r, t + 0.02, n + 12, 0.16, 2.4, 0.4); }); yield; const e = swell(0.3); yield* play(d, r, 0.1, 1.7, [43, 50, 58], 0.15, { cut: 900, env: e }); yield* play(d, r, 1.2, 1.9, [46, 53, 62], 0.15, { cut: 900, env: e }); yield* play(d, r, 2.4, 3.7, [38, 45, 50, 57], 0.2, { cut: 900, env: swell(0.2) }); return yield* out(yield* hall(d, 0.24, 2.6, 2600), 0.8, 1, 1.4);
  }],
  // something very large: a grinding figure in the basses, brass closing a half step at a time, drums
  boss: [1, function* (r) {
    const d = make(8.6), b = 0.3, s = u => min(1, u * 16) * pow(1 - u, 0.9); for (let i = 0; i < 16; i++) { yield* play(d, r, i * b, b * 1.05, [[38, 38, 39, 38, 41, 38, 39, 36][i % 8], [26, 26, 27, 26, 29, 26, 27, 24][i % 8], [50, 50, 51, 50, 53, 50, 51, 48][i % 8]], 0.22 + i * 0.011, { cut: 1000 + i * 90, env: s, n: 2, drive: 1.6, vib: 0 }); if (i % 4 === 0 || i > 11) drum(d, r, i * b, 0.75 + i * 0.04, 64); }
    const g = u => u * u * min(1, (1 - u) * 20); yield* play(d, r, 0.2, 4.6, [50, 57, 62, 63], 0.24, { cut: u => 500 + 2900 * u, env: g, n: 2, drive: 2 }); yield* choir(d, r, 1.2, 3.6, [62, 63, 68], 0.22, g, 700, 1150);
    const t = 16 * b; drum(d, r, t, 2.2, 54); drum(d, r, t + 0.02, 1.4, 80); toll(d, t, 38, 0.8, 2); yield; yield* play(d, r, t, 3.2, [26, 38, 50, 57, 62, 65, 69], 0.27, { cut: u => 3300 - 2500 * u, env: u => min(1, u * 40) * pow(1 - u, 2.4), n: 3, drive: 2.6, slide: -90 }); yield* choir(d, r, t, 3.4, [50, 53, 57, 62], 0.24, swell(0.1), 640, 1080); return yield* out(yield* hall(d, 0.2, 2.4, 3200), 0.95, 1.2, 1.3);
  }],
  // the end: a line stepping down from the root to the fifth, home once, and the box's first notes, very slow
  over: [1, function* (r) {
    const d = make(11), e = u => min(1, u / 0.2) * min(1, (1 - u) / 0.25); drum(d, r, 0, 1.8, 56); drum(d, r, 6.4, 1.6, 52); for (const [t, l, n] of [[0, 1.9, [38, 50, 57, 65]], [1.6, 1.9, [36, 48, 57, 63]], [3.2, 1.9, [34, 46, 53, 62]], [4.8, 1.9, [33, 45, 52, 61]], [6.4, 4.2, [38, 45, 53, 62]]]) { yield* play(d, r, t, l, n, 0.17, { cut: 1150, env: l > 2 ? swell(0.15) : e, n: 3, vib: 9 }); }
    yield* choir(d, r, 0.1, 6.6, [50, 57], 0.13, swell(0.5)); yield* choir(d, r, 6.4, 4, [50, 53, 57], 0.22, swell(0.2)); toll(d, 6.4, 38, 0.4, 2.4); [[7.2, 74], [7.9, 81], [8.7, 77], [9.6, 74]].forEach(([t, n]) => tine(d, r, t, n, 0.24, 2.2, 0.5)); return yield* out(yield* hall(d, 0.24, 2.8, 2800), 0.85, 1.05, 1.6);
  }],

  // ---- weapons that are not guns, and what they do
  ping: [2, function* (r) { const d = make(0.75); knock(d, r, 0, 0.5, [[2500, 0.3, 0.004]], 0.9, 4200); for (const [f, a, t] of [[2790, 1, 0.13], [2816, 0.6, 0.11], [4480, 0.5, 0.07], [6920, 0.35, 0.04], [1530, 0.22, 0.05]]) ring(d, 0.001, f * (0.99 + r() * 0.02), a * 0.4, t); for (const t of [0.31, 0.43, 0.5]) ring(d, t + r() * 0.02, 3350, 0.07, 0.05); return done(d, 0.7, 1.1, 0.1); }],
  // the storm horn of a ship let off in a room: the wall of air first, then the note it was riding on, and the spray coming down
  galeShot: [2, function* (r, k) {
    const d = make(2.1), h = make(2.1), n = h.length; thud(d, 0, 1.5, 150, 27, 0.2, 2.6); air(d, r, 0, 0.035, 2.6, 2600, 0.5); air(d, r, 0, 0.5, 2.4, u => 1500 * pow(1 - u, 2) + 160, 0.6, u => pow(1 - u, 1.6)); yield;
    let p = 0, q = 0, z = 0; const l = new Res(1), m = new Res(2.2); for (let i = 0; i < n; i++) { if (!(i % 12000)) yield; const t = i / RATE, f = (87.3 + k * 1.2) * (1.16 - 0.16 * min(1, t * 7) - 0.12 * max(0, t - 0.75)), e = min(1, t * 45) * (t < 0.75 ? 1 : exp(-(t - 0.75) * 5)); p += f / RATE; q += f * 1.335 / RATE; const y = tanh((sin(TAU * p) + 0.5 * sin(TAU * 2 * p) + 0.75 * sin(TAU * q)) * 3) + 0.35 * tanh(sin(TAU * p * 3) * 4) * (0.7 + 0.3 * sin(TAU * 31 * t)); z += ((r() * 2 - 1) - z) * 0.5; m.run(y + z * 0.35, 640); l.run(y * 0.7 + m.b * 0.5, 1500); h[i] = l.lo * e; } yield; for (let i = 0; i < n; i++) d[i] += h[i] * 0.95;
    air(d, r, 0.12, 1.7, 1.1, u => 900 - 650 * u, 0.8, u => sin(min(1, u * 1.3 + 0.1) * PI) ** 2); for (let i = 0; i < 26; i++) air(d, r, 0.25 + pow(r(), 1.5) * 1.3, 0.03, 0.35, 2600 + r() * 2600, 1.2); return yield* out(mono(yield* hall(d, 0.24, 1.6, 2000, 0.03)), 0.95, 2, 0.5);
  }],
  // coils let go at once: a slab of iron hit from inside, the whine falling away and climbing back to ready
  lodeShot: [2, function* (r) {
    const d = make(1.5); thud(d, 0, 1.4, 190, 34, 0.12, 2.8); knock(d, r, 0, 1.1, IRON(0.9), 1.4, 1700); knock(d, r, 0.012, 0.6, IRON(2.6), 0.9, 3200); air(d, r, 0, 0.05, 1.6, 2400, 0.6); yield; let p = 0, q = 0; const n = d.length, b = new Res(3); for (let i = 0; i < n; i++) { if (!(i % 12000)) yield; const t = i / RATE, f = t < 0.32 ? 190 + 1500 * exp(-t * 13) : 190 + 1250 * pow((t - 0.32) / 1.18, 1.7), e = t < 0.32 ? 0.5 * exp(-t * 4) : 0.05 + 0.2 * pow((t - 0.32) / 1.18, 1.2) * (t > 1.2 ? max(0, 1 - (t - 1.2) * 18) : 1); p += f / RATE; q += f * 1.507 / RATE; b.run(tanh((sin(TAU * p) + 0.6 * sin(TAU * q)) * 2) + (i % 200 < 20 ? 0.4 : 0), f * 1.4); d[i] += b.b * 0.33 * e; } knock(d, r, 1.21, 0.22, IRON(5), 0.6, 3000); yield; return yield* out(mono(yield* hall(d, 0.2, 1.3, 2400)), 0.95, 1.8, 0.2);
  }],
  // 2.4 seconds of iron being asked for: two low notes beating faster and faster, plates creeping, grit and nails arriving
  lodePull: [1, function* (r) {
    const L = 2.4, d = make(L + 0.1), n = L * RATE; let p = 0, q = 0, s = 0; const a = new Res(4), b = new Res(6); for (let i = 0; i < n; i++) { if (!(i % 12000)) yield; const u = i / n, f = 49 + 34 * u * u; p += f / RATE; q += (f * 1.02 + 5 * u * u + 1) / RATE; s += f * 4.03 * (1 + 0.05 * sin(TAU * 7 * u * u * 3)) / RATE; const y = tanh((sin(TAU * p) + sin(TAU * q)) * 2.4) + 0.4 * tanh(sin(TAU * s) * 3 * u); a.run(y, 180 + 620 * u); b.run(y, 1050 + 500 * u); d[i] = (y * 0.4 + a.b * 0.8 + b.b * 0.45 * u) * min(1, i / 900) * (0.35 + 0.65 * u) * min(1, (n - i) / 700); } yield;
    throat(d, r, { from: 0.1, len: 2.3, pitch: u => 27 + 30 * u, mouth: u => 0.2 + 0.7 * u, rasp: 1, breath: 0.5, size: 1.9, vol: 0.55, attack: 0.4 }); air(d, r, 0, L, 0.7, u => 350 + 1500 * u * u, 1.3, u => u * u); yield; for (let i = 0; i < 42; i++) { const u = pow(r(), 0.5); knock(d, r, u * (L - 0.1), 0.08 + 0.14 * u * r(), [[900 + r() * 2600, 0.5, 0.02], [2100 + r() * 2500, 0.3, 0.012]], 0.5, 2600); } yield; return yield* out(mono(yield* hall(d, 0.16, 1.2, 2400)), 0.8, 1.5, 0.12);
  }],
  lodeCrush: [2, function* (r) { const d = make(1.7); air(d, r, 0, 0.09, 1.4, u => 500 + 2200 * u, 0.9, u => u * u); const t = 0.085; thud(d, t, 1.6, 170, 26, 0.22, 2.8); air(d, r, t, 0.3, 2, u => 2600 * pow(1 - u, 2) + 200, 0.6); knock(d, r, t, 1, IRON(0.62), 1.4, 1300); for (let i = 0; i < 8; i++) knock(d, r, t + 0.02 + i * i * 0.008, 0.7 / (1 + i * 0.35), IRON(1.6 + r() * 2.6), 0.9, 2300); yield; splinter(d, r, t, 0.5, 14, 0.5, 0.8); return yield* out(mono(yield* hall(d, 0.24, 1.6, 2200)), 0.95, 2.1, 0.5); }],
  // a string let go under four hundred pounds: limbs slap home, the cable twangs dead, the bolt goes away hissing
  bow: [3, function* (r) { const d = make(0.55); thud(d, 0, 1, 230, 78, 0.03, 2.2); knock(d, r, 0, 1, WOOD(1.15), 1.4, 2300); knock(d, r, 0.007, 0.5, IRON(4.4), 0.8, 3300); for (const [m, a, t] of [[1, 0.5, 0.07], [2.02, 0.35, 0.05], [3.07, 0.3, 0.035], [5.2, 0.2, 0.02]]) ring(d, 0.001, 98 * m * (0.98 + r() * 0.04), a * 0.8, t); air(d, r, 0.004, 0.3, 0.7, u => 3800 - 2900 * u, 1.3, u => pow(1 - u, 2.4)); knock(d, r, 0.052, 0.18, WOOD(2.2), 0.5, 2200); return done(d, 0.9, 1.8, 0.1); }],
  // a stroke of lightning at arm's length: the snap, the tear, the clap under it
  bolt: [3, function* (r) { const d = make(1.3); air(d, r, 0, 0.012, 3.4, 4200, 0.5); thud(d, 0.001, 1.3, 210, 36, 0.13, 2.6); air(d, r, 0.004, 0.24, 2.2, u => 3000 * pow(1 - u, 1.5) + 260, 0.6); for (let i = 0; i < 34; i++) { const u = pow(r(), 1.8); air(d, r, 0.02 + u * 0.55, 0.012 + r() * 0.012, 1.5 * (1 - u), 1900 + r() * 5200, 1.1); } yield; const f = new Res(0.7); let e = 0; for (let i = 0; i < d.length; i++) { const u = i / d.length; if (!(i % 700)) e += (r() - e) * 0.6; d[i] += f.run(r() * 2 - 1, 380 - 240 * u) * 2 * e * pow(1 - u, 2); } return done(d, 0.95, 2.1, 0.3); }],

  // ---- the air. Loops, then the things that happen now and then
  place: [1, function* (r) { const d = make(16), a = new Res(1.4), b = new Res(5), c = new Res(0.8); let g = 0.4, h = 0.3, gt = 0.5, ht = 0.3; for (let i = 0; i < d.length; i++) { if (!(i % 9000)) { gt = 0.15 + r() * 0.85; ht = r() * r(); yield; } g += (gt - g) * 0.00006; h += (ht - h) * 0.00008; const w = r() * 2 - 1; if (!(i & 15)) { a.w = 210 + 330 * g; b.w = 640 + 260 * h; } d[i] = a.run(w, a.w) * g * 0.8 + b.run(w, b.w) * h * 0.35 + c.run(w, 85) * 0.5; } return yield* loop(d, 14, [[41.2, 0.09], [43.7, 0.09]]); }],
  dread: [1, function* (r) { const d = make(14); yield* play(d, r, 0, 14, [38, 39, 45, 46, 53], 0.4, { cut: u => 560 + 260 * sin(u * 23), env: () => 1, n: 2, spread: 8 }); return yield* loop(d, 12); }],
  // when they are all around you: a high thread of strings and the basses digging, twice a second
  strain: [1, function* (r) { const d = make(9.6); yield* play(d, r, 0, 9.6, [69, 70], 0.1, { cut: 2300, env: u => 0.6 + 0.4 * sin(u * 19), n: 2, trem: 9 }); for (let i = 0; i < 20; i++) yield* play(d, r, i * 0.48, 0.44, [i % 8 === 6 ? 39 : 38, i % 8 === 6 ? 27 : 26], i % 4 ? 0.3 : 0.45, { cut: 620, env: u => min(1, u * 14) * pow(1 - u, 1.6), n: 1, drive: 1.5, vib: 0 }); return yield* loop(d, 7.68); }],
  // zenith, dusk on the lake. Outside: wind squeezed between the towers, and the port humming under it
  zOut: [1, function* (r) {
    const d = make(20), a = new Res(1.1), b = new Res(16), c = new Res(22), e = new Res(0.8), f = new Res(2.2); let g = 0.4, gt = 0.5, h = 0.2, ht = 0.3, lp = 0; for (let i = 0; i < d.length; i++) { if (!(i % 7200)) { gt = 0.12 + r() * 0.88; ht = pow(r(), 1.6); yield; } g += (gt - g) * 0.00005; h += (ht - h) * 0.00005; const w = r() * 2 - 1; if (!(i & 15)) { a.w = 170 + 380 * g; b.w = 392 + 70 * h; c.w = 611 + 120 * g; f.w = 1500 + 900 * g; } lp += (w - lp) * 0.02; d[i] = a.run(w, a.w) * g * 0.9 + (b.run(w, b.w) * h * 0.9 + c.run(w, c.w) * h * g * 0.6) + e.run(w, 62) * 0.55 + f.run(w, f.w) * g * g * 0.1; }
    return yield* loop(d, 17, [[49, 0.04], [98.1, 0.02]]);
  }],
  // behind the glass: the same wind through a wall, air in the ducts, a lift somewhere
  zIn: [1, function* (r) { const d = make(14), a = new Res(1), b = new Res(9), c = new Res(0.8); let g = 0.4, gt = 0.5; for (let i = 0; i < d.length; i++) { if (!(i % 9000)) { gt = 0.1 + r() * 0.9; yield; } g += (gt - g) * 0.00005; const w = r() * 2 - 1; d[i] = a.run(w, 130) * (0.35 + g) * 0.9 + b.run(w, 233) * g * 0.16 + c.run(w, 420) * 0.13; } for (let i = 0; i < 5; i++) knock(d, r, 1 + r() * 11, 0.05, [[190, 0.6, 0.07], [430, 0.3, 0.04]], 0.1, 500); return yield* loop(d, 12, [[60, 0.05], [120, 0.035]]); }],
  // under the street: mains in old iron, a tube that will not quite light, damp air
  zBelow: [1, function* (r) { const d = make(12), a = new Res(1), b = new Res(6), c = new Res(3); let e = 0, p = 0; for (let i = 0; i < d.length; i++) { if (!(i % 6000)) yield; const w = r() * 2 - 1; if (!(i % 2400)) e = r() < 0.12 ? 1 : 0; p += 120 / RATE; const z = (p % 1) < 0.06 ? 1 : 0; d[i] = a.run(w, 105) * 0.5 + b.run(w, 310) * 0.07 + c.run(z * (0.35 + e), 2900) * 0.5; } return yield* loop(d, 10, [[60, 0.16], [120, 0.2], [180, 0.07], [240, 0.08], [360, 0.045], [480, 0.02], [600, 0.014]]); }],
  // the harbour's horn, a mile off: a high note and the low one under it, and the hill giving both back
  zHorn: [1, function* (r) { const d = make(9), o = make(9), l = new Res(0.8); for (const [t, len, n] of [[0.1, 1.7, 53], [1.95, 2.5, 45]]) { const e = u => min(1, u / 0.1) * min(1, (1 - u) / 0.14); yield* play(d, r, t, len, [n, n + 12], 0.3, { cut: 900, env: e, n: 2, spread: 2, vib: 0, drive: 2, slide: -35 }); yield* play(d, r, t, len, [n - 12], 0.18, { cut: 500, env: e, n: 1, vib: 0 }); } for (const [t, g, f] of [[0, 1, 620], [0.83, 0.34, 420], [1.9, 0.2, 300]]) { const s = t * RATE | 0; l.l = l.b = 0; for (let i = s; i < o.length; i++) { l.run(d[i - s], f); o[i] += l.lo * g; if (!(i % 40000)) yield; } } return yield* out(yield* hall(o, 0.4, 3.4, 1300, 0.05), 0.7, 1, 1.5); }],
  // a laker going out: her engines through the water, one long call
  zShip: [1, function* (r) { const d = make(14), o = make(14), l = new Res(0.7), s = u => sin(u * PI) ** 1.3; let p = 0; for (let i = 0; i < d.length; i++) { if (!(i % 20000)) yield; const u = i / d.length; p += (2.1 + 0.15 * u) / RATE; const q = p % 1; d[i] = (sin(TAU * p * 18) * 0.3 + sin(TAU * p * 27.03) * 0.16) * exp(-q * 3) * s(u) * 0.7; } yield; yield* play(d, r, 4.6, 4.6, [38, 45.1, 50], 0.22, { cut: 520, env: u => min(1, u / 0.08) * min(1, (1 - u) / 0.12), n: 2, spread: 3, vib: 0, drive: 2, slide: -45 }); for (let i = 0; i < d.length; i++) { l.run(d[i], 330); o[i] = l.lo; if (!(i % 40000)) yield; } return yield* out(yield* hall(o, 0.5, 3.6, 900, 0.06), 0.6, 1, 2); }],
  zDrip: [4, function* (r) { const d = make(1.4), n = r() < 0.4 ? 2 : 1; for (let k = 0; k < n; k++) { const t = k * (0.16 + r() * 0.12) + 0.005, f = 900 + r() * 1100, o = t * RATE | 0; let p = 0; for (let i = 0; i < 1500; i++) { const s = i / RATE; p += TAU * f * (1 + 5 * s) / RATE; d[o + i] += sin(p) * exp(-s * 85) * min(1, i / 12) * (1 - k * 0.5); } knock(d, r, t, 0.12, [[2600, 0.4, 0.003]], 0.5, 3800); } return yield* out(mono(yield* hall(d, 0.42, 1.9, 2600, 0.02)), 0.5, 1, 0.4); }],
};
export const PIECES = Object.fromEntries(Object.entries(KIT).map(([k, v]) => [k, v[0]]));
export const piece = (name, i = 0) => KIT[name][1](dice(i * 7919 + name.length * 104729 + name.charCodeAt(0) * 31 + name.charCodeAt(1) * 7 + name.charCodeAt(2)), i);      // the generator
export const whole = (name, i) => { const g = piece(name, i); let q; do q = g.next(); while (!q.done); return q.value; };                                               // all of it at once
// Which loop belongs to which place, how loud on each level (outside, inside, below), and what may be heard there: [sound, shortest wait, longest wait, loudness by level]
export const AIR = {
  own: { beds: { place: [0.24, 0.13, 0.13] }, now: [] },
  zenith: { beds: { zOut: [0.3, 0.05, 0], zIn: [0, 0.24, 0], zBelow: [0, 0, 0.12] }, now: [['zHorn', 38, 75, [0.21, 0.09, 0.04]], ['zShip', 95, 190, [0.24, 0.11, 0.06]], ['zDrip', 1.6, 6.5, [0, 0, 0.3]]] },
};
