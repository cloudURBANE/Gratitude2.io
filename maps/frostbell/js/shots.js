// Gunshots written sample by sample into buffers, once, when sound first unlocks. No browser needed, so tools can listen to them too.
// A shot is: the crack of the round, the push of the muzzle blast, a chest thump, burning gas (noise that darkens as it dies) and the action clattering.
const { sin, exp, tanh, abs, max, min, PI, floor } = Math, TAU = 2 * PI;
const dice = s => () => { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; const t = Math.imul(s ^ s >>> 12, 0x297a2d39); return ((t ^ t >>> 15) >>> 0) / 4294967296; };
// crack: level. T: length of the blast's positive phase in ms. boom [from Hz, to Hz, decay s, level]. gas [decay s, brightness Hz, level, long tail level]. steel: [seconds, level] clacks. drive: how hard it is pushed.
export const SHOT = {
  pistol: { n: 8, len: 0.42, vol: 0.95 },      // written on its own, in glock() below
  smg: { n: 4, len: 0.26, crack: 1.0, T: 0.8, boom: [300, 70, 0.018, 0.75], gas: [0.0095, 5800, 1.1, 0.1], steel: [[0.016, 0.22], [0.04, 0.26]], ring: 0.94, drive: 1.6, vol: 0.8 },
  ar: { n: 4, len: 0.36, crack: 1.4, T: 1.1, boom: [240, 58, 0.023, 0.95], gas: [0.0135, 6600, 1.3, 0.16], steel: [[0.022, 0.16], [0.055, 0.2]], ring: 0.86, drive: 1.5, vol: 0.9 },
  lmg: { n: 4, len: 0.4, crack: 1.3, T: 1.5, boom: [160, 52, 0.032, 1.1], gas: [0.0165, 5200, 1.4, 0.18], steel: [[0.024, 0.24], [0.062, 0.26]], ring: 0.7, drive: 2.1, vol: 0.95 },
  minigun: { n: 5, len: 0.24, crack: 1.1, T: 1.1, boom: [175, 62, 0.018, 0.95], gas: [0.0095, 5600, 1.3, 0.1], steel: [], ring: 1, drive: 2, vol: 0.85 },
  shotgun: { n: 2, len: 0.75, crack: 0.9, T: 3, boom: [140, 44, 0.05, 1.1], gas: [0.036, 4200, 2, 0.2], steel: [], ring: 0.7, drive: 1.6, vol: 1 },
  magnum: { n: 2, len: 0.7, crack: 1.5, T: 2.2, boom: [155, 46, 0.042, 1.1], gas: [0.028, 5600, 1.9, 0.2], steel: [], ring: 1, drive: 1.7, vol: 1 },
  sniper: { n: 2, len: 0.9, crack: 1.9, T: 2.4, boom: [135, 42, 0.055, 1.1], gas: [0.034, 6400, 2.1, 0.26], steel: [], ring: 0.8, drive: 1.7, vol: 1 },
};
const STEEL = [[1730, 0.5, 0.011], [2690, 0.8, 0.008], [3920, 1, 0.006], [5480, 0.7, 0.0042], [7350, 0.45, 0.003]];
// one strike of metal on metal, added into d from sample `at`
function clack(d, sr, at, level, pitch, r) { const n = min(d.length - at, sr * 0.05 | 0); for (const [f, a, tau] of STEEL) { const w = TAU * f * pitch * (0.97 + r() * 0.06) / sr, k = exp(-1 / (tau * sr)), g = level * a * 0.4; let e = g, p = r() * 6; for (let i = 0; i < n; i++) { d[at + i] += sin(p) * e * min(1, i / 6); p += w; e *= k; } } let e = level * 0.9, last = 0; const k = exp(-1 / (0.0016 * sr)); for (let i = 0; i < n && e > 1e-4; i++) { const w = r() * 2 - 1; d[at + i] += (w - last) * 0.5 * e; last = w; e *= k; } }
// remove rumble nobody can hear, push into the shaper, fade the end, set the peak
function finish(d, sr, drive, peak) { let lp = 0, hi = 0; const k = 1 - exp(-TAU * 32 / sr); for (let i = 0; i < d.length; i++) { lp += (d[i] - lp) * k; d[i] = tanh((d[i] - lp) * drive); hi = max(hi, abs(d[i])); } const f = min(d.length, sr * 0.03 | 0), g = peak / (hi || 1); for (let i = 0; i < d.length; i++) d[i] *= g * min(1, (d.length - i) / f); return d; }
export function shot(sr, id, take) {
  if (id === 'pistol') return glock(sr, take);
  const s = SHOT[id], r = dice(take * 7919 + id.length * 104729 + id.charCodeAt(0)), v = a => 1 + (r() - 0.5) * a, d = new Float32Array(floor(s.len * sr)), T = s.T / 1000 * v(0.16), Tc = 0.00034 * v(0.3), crack = s.crack * v(0.3), [f0, f1, bd, bl] = s.boom, [gd, gf, gl, gt] = s.gas, w0 = f0 * v(0.12), g1 = gd * v(0.22), bright = gf * v(0.2), at = 0.0004 + r() * 0.0003; let ph = 0, a = 0, b = 0, c = 0, last = 0;
  // every decay is a running product, not an exp() per sample: an old phone writes a take in a few milliseconds
  const K = tau => exp(-1 / (tau * sr)), kF = K(0.0011), kB = K(T / 1.5), kP = K(0.014), kD = K(bd), kR = K(0.0012), kG = K(g1), kL = K(g1 * 6), kC = K(g1 * 1.1 / 16); let eF = crack * 0.75, eB = 1.5, eP = 1, eD = 2.6, eR = 1, eG = 1, eL = gt, eC = 1, cut = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / sr, w = r() * 2 - 1; let y = 0; if (t < Tc) y += crack * (1 - 2 * t / Tc); if (t < 0.012) { y += (w - last) * eF; eF *= kF; } last = w;                                    // N-wave and its fizz
    const u = t - at; if (u > 0) { if (eB > 1e-4) { y += (1 - u / T) * eB; eB *= kB; } ph += TAU * (f1 + (w0 - f1) * eP) / sr; eP *= kP; if (eD > 1e-3) { y += bl * 0.62 * tanh(sin(ph) * eD) * (1 - eR); eD *= kD; eR *= kR; } }
    if (!(i & 15)) { cut = 1 - exp(-TAU * (650 + bright * eC) / sr); eC *= kC; } a += (w - a) * cut; b += (a - b) * cut; c += (b - c) * 0.02; y += (b - c) * gl * 4.6 * (eG + eL); eG *= kG; eL *= kL;
    d[i] = y;
  }
  for (const [t, l] of s.steel) clack(d, sr, (t * v(0.12) * sr) | 0, l * v(0.4), s.ring * v(0.08), r); return finish(d, sr, s.drive * v(0.12), s.vol);
}
// The G19: a 9 mm out of a four inch barrel, run by a trigger that is forced forward after every round. What the ear picks out of a burst like that:
// a hard dry crack with almost no rise time, a short bark of gas under it, the ground and walls answering within a few hundredths of a second, and between
// two shots the slide slapping back and home and the trigger's reset. No two rounds are alike: powder, cadence and grip all wander a little.
const EARLY = [[0.0046, -0.34, 5200], [0.0083, 0.27, 4300], [0.0137, 0.24, 3400], [0.0215, -0.19, 2700], [0.0332, 0.15, 2100], [0.0508, 0.11, 1500], [0.074, 0.08, 1100]];
function glock(sr, take) {
  const r = dice(take * 7919 + 1907), v = a => 1 + (r() - 0.5) * a, n = floor(SHOT.pistol.len * sr), dry = new Float32Array(n), K = t => exp(-1 / (t * sr)), T = 0.00046 * v(0.2), hot = v(0.25);
  let a = 0, b = 0, hp = 0, lo1 = 0, lo2 = 0, ph = r(), e1 = 1.9 * hot, e2 = 0.62, e3 = 0.13, eb = 1, cut = 0; const k1 = K(0.0021 * v(0.2)), k2 = K(0.0092 * v(0.2)), k3 = K(0.052), kb = K(0.0125 * v(0.15)), kl = 1 - exp(-TAU * 230 / sr), bright = 8200 * v(0.2);
  for (let i = 0; i < n; i++) {
    const t = i / sr, w = r() * 2 - 1; let y = 0; if (t < T * 6) y += (t < 0.00004 ? t / 0.00004 : 1) * 2.5 * hot * (1 - t / T) * exp(-1.1 * t / T);      // the pressure wave: up at once, down, and a longer pull below
    if (!(i & 15)) cut = 1 - exp(-TAU * (1300 + bright * exp(-t / 0.0075)) / sr); a += (w - a) * cut; b += (a - b) * cut; hp += (b - hp) * kl; y += (b - hp) * 2.3 * (e1 + e2 + e3); e1 *= k1; e2 *= k2; e3 *= k3;
    lo1 += (w - lo1) * 0.2 * 44100 / sr; lo2 += (lo1 - lo2) * 0.13 * 44100 / sr; ph += TAU * (118 + 260 * exp(-t / 0.0045)) / sr; y += eb * min(1, t * 2600) * (0.5 * sin(ph) + 3.6 * lo2); eb *= kb;                     // the bark in its chest: half note, half rumble
    dry[i] = tanh(y * 1.25);
  }
  const d = dry.slice(); for (const [t0, l, f] of EARLY) { const s = (t0 * v(0.14) * sr) | 0, k = 1 - exp(-TAU * f / sr), g = l * v(0.3); let q = 0; for (let i = s; i < n; i++) { q += (dry[i - s] - q) * k; d[i] += q * g; } }
  const knock = (t0, l, f, tau, thud) => { const s = t0 * sr | 0, k = 1 - exp(-TAU * f / sr), g = K(tau); let e = l, q = 0, z = 0, p = r() * 6; for (let i = s; i < n && e > 1e-4; i++) { const w = r() * 2 - 1; q += (w - q) * k; z += (q - z) * k * 0.35; d[i] += (q - z) * 1.6 * e + sin(p) * e * thud; p += TAU * 640 / sr; e *= g; } };
  knock(0.0098 * v(0.1), 0.17, 6200, 0.0022, 0.25); knock(0.0335 * v(0.1), 0.24, 5200, 0.0034, 0.4); knock(0.0362 * v(0.1), 0.11, 8200, 0.0016, 0); knock(0.0452 * v(0.08), 0.075, 9000, 0.0011, 0);      // slide back, slide home, barrel locking up, trigger reset
  return finish(d, sr, 1.35 * v(0.1), SHOT.pistol.vol);
}
// What the place answers with after the last shot. Outside: slaps coming back off the canyon, each duller. Inside: a short hard room.
export function tail(sr, inside, take) {
  const r = dice(take * 31 + (inside ? 5 : 77)), len = inside ? 0.55 : 1.5, d = new Float32Array(floor(len * sr)); let a = 0, b = 0, c = 0; const slaps = inside ? [[0.004, 0.5, 0.03], [0.013, 0.45, 0.03], [0.021, 0.5, 0.05], [0.034, 0.4, 0.07]] : [[0.045, 0.32, 0.05], [0.11, 0.5, 0.07], [0.2, 0.7, 0.1], [0.34, 0.42, 0.14], [0.52, 0.3, 0.2]], S = slaps.map(([t, l, k]) => [t * (0.92 + r() * 0.16), l * (0.8 + r() * 0.4), k]);
  let cut = 0, e = 0, e2 = 0; for (let i = 0; i < d.length; i++) { const w = r() * 2 - 1; if (!(i & 31)) { const t = i / sr; cut = 1 - exp(-TAU * (inside ? 350 + 3600 * exp(-t / 0.07) : 180 + 1900 * exp(-t / 0.22)) / sr); e2 = inside ? 0.5 * exp(-t / 0.1) : 0.22 * exp(-t / 0.4) * min(1, t / 0.03); for (const [t0, l, k] of S) if (t > t0) e2 += l * exp(-(t - t0) / k) * (1 - exp(-(t - t0) / (inside ? 0.0008 : 0.004))); } e += (e2 - e) * 0.06; a += (w - a) * cut; b += (a - b) * cut; c += (b - c) * (inside ? 0.02 : 0.009); d[i] = (b - c) * e * 2.4; }
  if (inside) for (const [ms, g] of [[7.3, 0.42], [11.9, 0.34]]) { const n = ms / 1000 * sr | 0; for (let i = n; i < d.length; i++) d[i] += d[i - n] * g; } return finish(d, sr, 1.5, 0.7);
}
// handling noises: 0 magazine out, 1 magazine home, 2 slide release, 3-5 brass on the floor
export function part(sr, k) {
  const r = dice(k * 997 + 13), d = new Float32Array(floor((k > 2 ? 0.3 : 0.22) * sr)), scrape = (t0, t1, l, f) => { let a = 0, b = 0; const c = 1 - exp(-TAU * f / sr); for (let i = t0 * sr | 0; i < t1 * sr; i++) { const u = (i / sr - t0) / (t1 - t0), w = r() * 2 - 1; a += (w - a) * c; b += (a - b) * 0.12; d[i] += (a - b) * l * sin(PI * u) * (0.6 + 0.4 * sin(i / sr * 900)); } }, thud = (t0, f, l, k2) => { const s = t0 * sr | 0; for (let i = s; i < d.length; i++) { const t = (i - s) / sr; d[i] += sin(TAU * f * t * (1 + 0.6 * exp(-t / 0.008))) * l * exp(-t / k2) * min(1, t * 2000); } };
  if (k === 0) { clack(d, sr, 40, 0.5, 0.9, r); scrape(0.015, 0.13, 0.5, 3000); thud(0, 190, 0.35, 0.02); } else if (k === 1) { scrape(0, 0.05, 0.5, 2600); clack(d, sr, 0.05 * sr | 0, 0.75, 0.62, r); clack(d, sr, 0.058 * sr | 0, 0.4, 1.1, r); thud(0.05, 145, 0.4, 0.02); } else if (k === 2) { clack(d, sr, 30, 0.45, 1.25, r); scrape(0.004, 0.03, 0.6, 5200); clack(d, sr, 0.03 * sr | 0, 1, 0.78, r); clack(d, sr, 0.041 * sr | 0, 0.4, 1.05, r); thud(0.03, 185, 0.3, 0.016); }
  else { const base = [4150, 4780, 3720][k - 3]; let at = 0, l = 1, gap = 0.075 + r() * 0.03; for (let h = 0; h < 4; h++) { const s = at * sr | 0; for (const [m, a, tau] of [[1, 1, 0.034], [1.53, 0.6, 0.022], [2.31, 0.42, 0.013], [2.94, 0.2, 0.008]]) { const f = base * m * (0.985 + r() * 0.03); if (f > sr * 0.45) continue; const w = TAU * f / sr, k1 = exp(-1 / (tau * sr)), rise = 6000 / sr, n = min(d.length - s, tau * 7 * sr | 0); let e = a * l * 0.4; for (let i = 0; i <= n && s + i < d.length; i++) { d[s + i] += sin(w * i) * e * min(1, i * rise); e *= k1; } } at += gap; gap *= 0.62; l *= 0.55; } }
  return finish(d, sr, k > 2 ? 0.9 : 1.6, k > 2 ? 0.5 : 0.8);
}
