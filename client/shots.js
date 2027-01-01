// Gunshots written sample by sample into buffers, once, when sound first unlocks. No browser needed, so tools can listen to them too.
// A shot is: the crack of the round, the push of the muzzle blast, a chest thump, burning gas (noise that darkens as it dies) and the action clattering.
const { sin, exp, tanh, abs, max, min, PI, floor } = Math, TAU = 2 * PI;
const dice = s => () => { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; const t = Math.imul(s ^ s >>> 12, 0x297a2d39); return ((t ^ t >>> 15) >>> 0) / 4294967296; };
// crack: level. T: length of the blast's positive phase in ms. boom [from Hz, to Hz, decay s, level]. gas [decay s, brightness Hz, level, long tail level]. drive: how hard it is pushed.
// roll [cutoff Hz, decay s, level]: the low air that keeps moving after the bang. near [level, spread]: ground and walls answering. act: the action, [seconds, level, brightness Hz, decay s, body Hz], as many as move.
export const SHOT = {
  pistol: { n: 8, len: 0.42, vol: 0.95 },      // written on its own, in glock() below
  smg: { n: 4, len: 0.3, crack: 1.2, T: 0.7, boom: [280, 88, 0.02, 0.64], gas: [0.009, 6200, 1.15, 0.12], roll: [680, 0.03, 0.43], near: [0.75, 0.9], act: [[0.017, 0.16, 6400, 0.002, 760], [0.038, 0.26, 5200, 0.0034, 520]], drive: 1.55, vol: 0.85 },
  ar: { n: 4, len: 0.42, crack: 1.7, T: 0.9, boom: [230, 66, 0.026, 0.76], gas: [0.0125, 7200, 1.35, 0.18], roll: [550, 0.05, 0.54], near: [0.9, 1.1], act: [[0.024, 0.12, 5600, 0.003, 600], [0.056, 0.2, 6600, 0.0028, 840]], drive: 1.5, vol: 0.92 },
  lmg: { n: 4, len: 0.46, crack: 1.5, T: 1.5, boom: [165, 54, 0.036, 0.92], gas: [0.017, 5400, 1.45, 0.2], roll: [440, 0.065, 0.72], near: [0.9, 1.3], act: [[0.026, 0.22, 3800, 0.005, 330], [0.064, 0.28, 4400, 0.005, 420], [0.081, 0.09, 7000, 0.002, 900]], drive: 1.9, vol: 0.95 },
  minigun: { n: 5, len: 0.26, crack: 1.3, T: 1, boom: [180, 66, 0.02, 0.8], gas: [0.0095, 6000, 1.3, 0.12], roll: [490, 0.035, 0.5], near: [0.7, 1], act: [[0.022, 0.08, 5200, 0.002, 500]], drive: 1.9, vol: 0.85 },
  shotgun: { n: 3, len: 0.9, crack: 1.1, T: 3, boom: [145, 44, 0.06, 0.96], gas: [0.036, 4400, 2, 0.24], roll: [390, 0.13, 1.22], near: [0.95, 1.6], act: [], drive: 1.6, vol: 1 },
  magnum: { n: 3, len: 0.8, crack: 1.9, T: 1.9, boom: [165, 48, 0.046, 0.92], gas: [0.027, 6200, 1.9, 0.24], roll: [470, 0.1, 1.01], near: [1, 1.4], act: [[0.012, 0.1, 5200, 0.003, 900]], drive: 1.65, vol: 1 },
  sniper: { n: 3, len: 1.15, crack: 2.4, T: 2.2, boom: [135, 40, 0.065, 0.96], gas: [0.033, 6800, 2.1, 0.3], roll: [340, 0.18, 1.44], near: [1, 2.1], act: [], drive: 1.65, vol: 1 },
  // open bolt, a hot little bottle-necked round, a stamped jacket that rattles round every shot
  ppsh: { n: 6, len: 0.3, crack: 1.9, T: 0.55, boom: [310, 104, 0.015, 0.68], gas: [0.0068, 7600, 1.3, 0.09], roll: [730, 0.022, 0.36], near: [0.8, 0.75], act: [[0.013, 0.2, 7600, 0.0022, 980], [0.027, 0.32, 5000, 0.004, 430], [0.0325, 0.17, 8200, 0.002, 1310], [0.046, 0.34, 4300, 0.0042, 360], [0.0505, 0.14, 7800, 0.0024, 1120]], drive: 1.5, vol: 0.88 },
  // a heavy round and a long, loose piston: hard edge, thick middle, and the carrier clacking both ways
  scar: { n: 5, len: .39, crack: 1.96, T: .83, boom: [248, 74, .024, .82], gas: [.010, 8100, 1.46, .145], roll: [622, .046, .51], near: [.94, 1.06], act: [[.017, .17, 4980, .0034, 580], [.045, .28, 6100, .0037, 730], [.051, .1, 7900, .002, 1140]], drive: 1.61, vol: .92 },
  ak: { n: 5, len: 0.5, crack: 2.2, T: 1.35, boom: [205, 58, 0.034, 0.96], gas: [0.0165, 6400, 1.6, 0.2], roll: [470, 0.07, 0.79], near: [1, 1.3], act: [[0.021, 0.3, 4200, 0.005, 410], [0.027, 0.13, 7600, 0.002, 1050], [0.063, 0.38, 4900, 0.0052, 520], [0.0675, 0.17, 7800, 0.0026, 1240]], drive: 1.85, vol: 0.98 },
  // full rifle power: a whip of a crack over a boom that carries across a field, the long rod running under it
  garand: { n: 4, len: 0.95, crack: 2.4, T: 1.9, boom: [160, 46, 0.055, 1], gas: [0.027, 6600, 1.9, 0.26], roll: [390, 0.14, 1.22], near: [1, 1.8], act: [[0.03, 0.2, 4200, 0.005, 380], [0.074, 0.27, 5200, 0.0045, 560]], drive: 1.7, vol: 1 },
  // two and a half drams of black weather
  double: { n: 3, len: 1.25, crack: 1.3, T: 4.2, boom: [130, 34, 0.09, 1.2], gas: [0.05, 3900, 2.2, 0.32], roll: [310, 0.22, 1.87], near: [1, 2.2], act: [], drive: 1.9, vol: 1 },
};
const STEEL = [[1730, 0.5, 0.011], [2690, 0.8, 0.008], [3920, 1, 0.006], [5480, 0.7, 0.0042], [7350, 0.45, 0.003]];
// one strike of metal on metal, added into d from sample `at`
function clack(d, sr, at, level, pitch, r) { const n = min(d.length - at, sr * 0.05 | 0); for (const [f, a, tau] of STEEL) { const w = TAU * f * pitch * (0.97 + r() * 0.06) / sr, k = exp(-1 / (tau * sr)), g = level * a * 0.4; let e = g, p = r() * 6; for (let i = 0; i < n; i++) { d[at + i] += sin(p) * e * min(1, i / 6); p += w; e *= k; } } let e = level * 0.9, last = 0; const k = exp(-1 / (0.0016 * sr)); for (let i = 0; i < n && e > 1e-4; i++) { const w = r() * 2 - 1; d[at + i] += (w - last) * 0.5 * e; last = w; e *= k; } }
// remove rumble nobody can hear, push into the shaper, fade the end, set the peak
function finish(d, sr, drive, peak) { let lp = 0, hi = 0; const k = 1 - exp(-TAU * 32 / sr); for (let i = 0; i < d.length; i++) { lp += (d[i] - lp) * k; d[i] = tanh((d[i] - lp) * drive); hi = max(hi, abs(d[i])); } const f = min(d.length, sr * 0.03 | 0), g = peak / (hi || 1); for (let i = 0; i < d.length; i++) d[i] *= g * min(1, (d.length - i) / f); return d; }
export function shot(sr, id, take) {
  if (id === 'pistol') return glock(sr, take);
  const s = SHOT[id], r = dice(take * 7919 + id.length * 104729 + id.charCodeAt(0)), v = a => 1 + (r() - 0.5) * a, n = floor(s.len * sr), dry = new Float32Array(n), [rf, rd, rl] = s.roll, T = s.T / 1000 * v(0.16), Tc = 0.00034 * v(0.3), crack = s.crack * v(0.3), [f0, f1, bd, bl] = s.boom, [gd, gf, gl, gt] = s.gas, w0 = f0 * v(0.12), g1 = gd * v(0.22), bright = gf * v(0.2), at = 0.0004 + r() * 0.0003; let ph = 0, a = 0, b = 0, c = 0, last = 0, m = 0, o = 0;
  // every decay is a running product, not an exp() per sample: an old phone writes a take in a few milliseconds
  const K = tau => exp(-1 / (tau * sr)), kF = K(0.0011), kB = K(T / 1.5), kP = K(0.014), kD = K(bd), kR = K(0.0012), kG = K(g1), kL = K(g1 * 6), kC = K(g1 * 1.1 / 16); let eF = crack * 0.75, eB = 1.5, eP = 1, eD = 2.6, eR = 1, eG = 1, eL = gt, eC = 1, cut = 0, eM = rl * 9; const kM = K(rd * v(0.2)), cM = 1 - exp(-TAU * rf / sr);
  for (let i = 0; i < n; i++) {
    const t = i / sr, w = r() * 2 - 1; let y = 0; if (t < Tc) y += crack * (1 - 2 * t / Tc); if (t < 0.012) { y += (w - last) * eF; eF *= kF; } last = w;                                    // N-wave and its fizz
    const u = t - at; if (u > 0) { if (eB > 1e-4) { y += (1 - u / T) * eB; eB *= kB; } ph += TAU * (f1 + (w0 - f1) * eP) / sr; eP *= kP; if (eD > 1e-3) { y += bl * 0.62 * tanh(sin(ph) * eD) * (1 - eR); eD *= kD; eR *= kR; } }
    if (!(i & 15)) { cut = 1 - exp(-TAU * (650 + bright * eC) / sr); eC *= kC; } a += (w - a) * cut; b += (a - b) * cut; c += (b - c) * 0.02; y += (b - c) * gl * 4.6 * (eG + eL); eG *= kG; eL *= kL;
    m += (w - m) * cM; o += (m - o) * cM; if (eM > 1e-3) { y += o * eM * (1 - eR); eM *= kM; }
    dry[i] = tanh(y * 0.8);
  }
  const d = dry.slice(), [nl, ns] = s.near; answer(d, dry, sr, r, nl, ns); for (const [t, l, f, tau, hz] of s.act) strike(d, sr, r, t * v(0.1), l * v(0.35), f * v(0.15), tau, hz * v(0.08), 0.3); return finish(d, sr, s.drive * v(0.12), s.vol);
}
// The G19: a 9 mm out of a four inch barrel, run by a trigger that is forced forward after every round. What the ear picks out of a burst like that:
// a hard dry crack with almost no rise time, a short bark of gas under it, the ground and walls answering within a few hundredths of a second, and between
// two shots the slide slapping back and home and the trigger's reset. No two rounds are alike: powder, cadence and grip all wander a little.
const EARLY = [[0.0046, -0.34, 5200], [0.0083, 0.27, 4300], [0.0137, 0.24, 3400], [0.0215, -0.19, 2700], [0.0332, 0.15, 2100], [0.0508, 0.11, 1500], [0.074, 0.08, 1100]];
// the place answering at once: each copy later, duller and weaker
function answer(d, dry, sr, r, level, spread) { const v = a => 1 + (r() - 0.5) * a; for (const [t0, l, f] of EARLY) { const s = (t0 * spread * v(0.14) * sr) | 0, k = 1 - exp(-TAU * f / sr), g = l * level * v(0.3); let q = 0; for (let i = s; i < d.length; i++) { q += (dry[i - s] - q) * k; d[i] += q * g; } } }
// a part of the gun arriving: a burst of grit with a short note of its own weight under it
function strike(d, sr, r, t0, l, f, tau, hz, thud) { const s = t0 * sr | 0, k = 1 - exp(-TAU * f / sr), g = exp(-1 / (tau * sr)); let e = l, q = 0, z = 0, p = r() * 6; for (let i = s; i < d.length && e > 1e-4; i++) { const w = r() * 2 - 1; q += (w - q) * k; z += (q - z) * k * 0.35; d[i] += (q - z) * 1.6 * e + sin(p) * e * thud; p += TAU * hz / sr; e *= g; } }
function glock(sr, take) {
  const r = dice(take * 7919 + 1907), v = a => 1 + (r() - 0.5) * a, n = floor(SHOT.pistol.len * sr), dry = new Float32Array(n), K = t => exp(-1 / (t * sr)), T = 0.00046 * v(0.2), hot = v(0.25);
  let a = 0, b = 0, hp = 0, lo1 = 0, lo2 = 0, ph = r(), e1 = 1.9 * hot, e2 = 0.62, e3 = 0.13, eb = 1, cut = 0; const k1 = K(0.0021 * v(0.2)), k2 = K(0.0092 * v(0.2)), k3 = K(0.052), kb = K(0.0125 * v(0.15)), kl = 1 - exp(-TAU * 230 / sr), bright = 8200 * v(0.2);
  for (let i = 0; i < n; i++) {
    const t = i / sr, w = r() * 2 - 1; let y = 0; if (t < T * 6) y += (t < 0.00004 ? t / 0.00004 : 1) * 2.5 * hot * (1 - t / T) * exp(-1.1 * t / T);      // the pressure wave: up at once, down, and a longer pull below
    if (!(i & 15)) cut = 1 - exp(-TAU * (1300 + bright * exp(-t / 0.0075)) / sr); a += (w - a) * cut; b += (a - b) * cut; hp += (b - hp) * kl; y += (b - hp) * 2.3 * (e1 + e2 + e3); e1 *= k1; e2 *= k2; e3 *= k3;
    lo1 += (w - lo1) * 0.2 * 44100 / sr; lo2 += (lo1 - lo2) * 0.13 * 44100 / sr; ph += TAU * (118 + 260 * exp(-t / 0.0045)) / sr; y += eb * min(1, t * 2600) * (0.5 * sin(ph) + 3.6 * lo2); eb *= kb;                     // the bark in its chest: half note, half rumble
    dry[i] = tanh(y * 1.25);
  }
  const d = dry.slice(); answer(d, dry, sr, r, 1, 1);
  const knock = (t0, l, f, tau, thud) => strike(d, sr, r, t0, l, f, tau, 640, thud);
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
// Reloads. Each gun is three moments (its cues in shared/guns.js) and, where there is one, the bolt worked by hand between shots.
// s: metal on metal, k: a duller strike [seconds, level, pitch]. r: something sliding [from, to, level, brightness]. t: weight [seconds, Hz, level, decay]. h: hollow, a drum or a hull [seconds, level, Hz].
const HAND = {
  shotgun: [0, 's.012,.3,1.2 r.02,.09,.3,2400 k.1,.5,300', 'r0,.05,.4,2000 h.05,.4,420 k.06,.5,260 s.07,.35,1.1 r.2,.25,.4,2000 h.25,.4,440 k.26,.5,280 s.27,.3,1.15', 'r0,.05,.6,3000 k.05,.8,260 s.055,.7,.7 r.13,.18,.6,3400 k.185,.9,230 s.19,.8,.8 t.185,130,.4,.03', 'r0,.055,.7,3000 k.058,.9,240 s.062,.8,.68 t.058,120,.45,.03 r.15,.205,.7,3600 k.21,1,210 s.214,.9,.8 t.21,105,.5,.035'],
  sniper: [0, 0, 0, 'r.04,.1,.6,4200 k.105,.8,300 s.107,.7,.8 s.13,.4,1.3', 's0,.5,1.35 k.004,.4,420 r.02,.085,.6,4200 k.09,.8,300 s.092,.7,.75 r.17,.23,.6,5000 k.235,.9,270 s.237,.8,.85 s.275,.6,1.25 k.277,.5,380'],
  magnum: [0, 's0,.5,1.4 k.006,.4,520 r.02,.05,.3,4000 s.06,.45,1 h.12,.3,1900 h.15,.25,2300 h.17,.25,2050', 's0,.3,1.6 r.01,.06,.4,3600 k.07,.6,440 s.073,.5,1.2', 'r0,.06,.3,5200 s.02,.16,2 s.034,.16,2 s.048,.16,2 k.075,.9,330 s.078,.8,.95'],
  lmg: [0, 's0,.6,1 k.02,.7,240 r.04,.2,.5,2200 k.21,.5,180 t.21,100,.4,.04', 'k0,.9,170 t0,95,.6,.05 s.03,.5,.8 h.03,.4,260 s.09,.2,1.7 s.11,.2,1.6 s.13,.2,1.8', 'r0,.07,.7,2800 k.075,.9,220 s.08,.8,.65 r.15,.19,.7,3400 k.195,1,190 s.2,.9,.72 t.195,110,.5,.04'],
  ppsh: [0, 's0,.6,1.15 h.01,.5,290 r.03,.13,.5,2600 h.15,.35,310 s.155,.2,2.1 s.17,.18,2.3 s.19,.16,2', 'h0,.8,230 k0,.7,210 t0,120,.5,.04 r.02,.07,.4,3000 s.075,.8,.95 k.08,.5,420 s.1,.18,2.2 s.115,.15,2', 'r0,.06,.7,3600 k.065,.7,320 s.067,.8,.9 h.07,.25,680'],
  double: [0, 's0,.55,1.2 k.005,.5,400 r.02,.09,.4,1800 k.1,.9,190 t.1,105,.5,.04 s.105,.5,.75 h.13,.5,760 h.138,.45,700', 'h0,.3,820 h.09,.2,760 r.02,.06,.4,2200 h.065,.6,380 k.067,.5,260 r.15,.19,.4,2200 h.195,.6,400 k.197,.5,270', 'r0,.045,.4,1700 k.05,1.1,170 t.05,92,.8,.05 s.052,1,.62 s.062,.5,1.1'],
  garand: [0, 'r0,.05,.6,4200 k.05,.7,310 s.052,.7,.95 s.09,.3,1.5', 'r0,.08,.6,2600 s.02,.2,1.9 s.04,.2,1.8 k.085,.8,250 s.088,.6,.9 t.085,130,.4,.03 s.12,.45,1.5', 'r0,.035,.8,4600 k.038,1.1,230 s.04,1,.74 t.038,105,.6,.04 s.052,.5,1.15 k.075,.3,520'],
  scar: [0, 's0,.53,1.2 k.012,.52,385 r.025,.082,.48,3200 h.083,.24,610', 'r0,.06,.39,3800 k.045,.86,290 s.049,.68,1.13 t.052,155,.36,.028', 'r0,.039,.58,4000 k.04,.82,395 s.043,.68,1.24 h.063,.36,780'],
  ak: [0, 's0,.6,1.05 k.008,.7,300 r.02,.1,.4,2400 h.03,.3,340', 's0,.4,1.2 r.01,.05,.4,2600 k.055,1,220 s.058,.8,.82 h.056,.4,300 t.055,120,.5,.035', 'r0,.055,.8,3400 k.06,.8,280 s.063,.8,.72 r.12,.155,.8,4200 k.16,1.1,220 s.163,1,.7 s.172,.4,1.3 t.16,110,.5,.035'],
  crossbow: [0, 's0,.4,1.1 k.01,.5,260 s.05,.22,1.8 s.085,.22,1.75 s.12,.22,1.8 s.155,.24,1.7 s.19,.26,1.7', 'r0,.05,.4,2200 k.055,.6,330 h.056,.3,520 s.1,.25,1.5', 'r0,.09,.4,1500 k.1,.9,240 s.104,.8,.95 t.1,140,.4,.03'],
  storm: [0, 's0,.5,.9 r.01,.16,.5,6500 k.06,.6,210 t.06,100,.5,.05', 'k0,.8,190 t0,95,.6,.05 s.01,.6,.7 r.03,.2,.35,7500', 's0,.8,.75 k0,.8,200 r.02,.22,.6,8200 t.02,70,.5,.09'],
  gale: [0, 's0,.6,.7 r.01,.2,.9,5200 k.05,.7,200 t.05,90,.5,.05', 'h0,.7,210 k.005,.8,170 t0,85,.6,.06 r.03,.07,.4,2200 s.09,.6,.8', 'k0,1,160 s.004,.9,.6 t0,80,.7,.07 r.03,.25,.5,3400 h.02,.4,150'],
  lodestone: [0, 's0,.5,.8 k.01,.8,180 t.01,80,.6,.07 r.03,.15,.4,1600', 'r0,.05,.5,1300 k.055,1.2,140 t.055,70,.9,.08 s.058,.8,.55 h.057,.4,190', 's0,.9,.6 k0,1,170 t0,75,.7,.08 s.05,.5,.9 s.1,.5,1.05 s.15,.5,1.2'],
};
export const hasHand = (id, k) => !!HAND[id]?.[k];
export function hand(sr, id, k) {
  const list = HAND[id][k].split(' ').map(q => [q[0], ...q.slice(1).split(',').map(Number)]), r = dice(id.charCodeAt(0) * 977 + id.length * 31 + k), d = new Float32Array((max(...list.map(q => q[0] === 'r' ? q[2] : q[1])) + 0.2) * sr | 0);
  for (const [w, a, b, c, e] of list) if (w === 's') clack(d, sr, a * sr | 0, b, c, r); else if (w === 'k') strike(d, sr, r, a, b * 0.8, 2600, 0.007, c, 0.7);
    else if (w === 'r') { let x = 0, y = 0, z = 0; const q = 1 - exp(-TAU * e / sr), h = 1 - exp(-TAU * e * 0.25 / sr), i0 = a * sr | 0, i1 = b * sr | 0; for (let i = i0; i < i1; i++) { const u = (i - i0) / (i1 - i0), w = r() * 2 - 1; if (!(i % 90)) z = 0.4 + 0.6 * r(); x += (w - x) * q; y += (x - y) * h; d[i] += (x - y) * c * 0.7 * z * sin(PI * u) ** 0.6; } }
    else if (w === 't') { const i0 = a * sr | 0; for (let i = i0; i < d.length; i++) { const t = (i - i0) / sr; d[i] += sin(TAU * b * t * (1 + 0.5 * exp(-t / 0.01))) * c * exp(-t / e) * min(1, t * 1500); } }
    else { const i0 = a * sr | 0; for (const [m, g, tau] of [[1, 0.5, 0.022], [2.3, 0.3, 0.012], [3.9, 0.2, 0.007]]) for (let i = i0; i < d.length; i++) { const t = (i - i0) / sr; d[i] += sin(TAU * c * m * t) * g * b * exp(-t / tau) * min(1, t * 4000); } }
  return finish(d, sr, 1.5, 0.85);
}
