// The Elder Ice Dragon's body, grown in code from the stock dragon sculpt when the game loads, so it adds nothing to the download:
// swept horns, a ridge of overlapping plates, blades on the tail, and the ice that breaks up through the ground when it attacks.
import * as THREE from 'three';
import { A, LOW } from './gfx.js';
import { SPARK, SMOKE, lit } from './fx.js';
import { iceScale } from './tower-effects.js';
import { clamp, lerp, raycast } from '../shared/world.js';
const { sin, cos, PI, hypot, max, min, round, abs, exp, random: R } = Math, TAU = PI * 2;
const LEATHER = 9, SCALES = 10, STEEL = 11, BONE = 13, ICE = 5, VEIL = 6, HIDE = 7;      // material layers, then the shader's surface flags
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = v => { const l = hypot(...v) || 1; return v.map(q => q / l); }, mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const dice = s => () => (s = (s * 16807) % 2147483647) / 2147483647;      // the same dragon on every phone

/* ---------- modelling, in the game's packed corner format ---------- */
class Kit {
  constructor(seed) { this.v = []; this.t = []; this.rnd = dice(seed); }
  vert(p, n, uv, tint, code, ao = 1, b = [0, 0, 0], w = [1, 0, 0]) { return this.v.push({ p, n, uv, tint, code, ao, b, w }) - 1; }
  // A piece of ice grown along a curve of [x, y, z, radius]: smooth from root to tip, with cut edges down its length. flat squeezes it into a blade standing in the plane of the curve.
  horn(path, bone, { sides = 6, flat = 1, steps = 7, rough = 0.1, side = [1, 0, 0] } = {}) {
    const n = path.length - 1, at = u => { const f = min(u * n, n - 1e-6), i = f | 0, t = f - i, P = k => path[clamp(k, 0, n)], a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); };
    const cut = Array.from({ length: sides }, (_, i) => [(i + (this.rnd() - 0.5) * 0.5) / sides * TAU, 1 - this.rnd() * rough * 2]), rings = Array.from({ length: steps + 1 }, (_, j) => { const u = j / steps, q = at(u), z = norm(add(at(min(1, u + 0.02)), at(max(0, u - 0.02)), -1).slice(0, 3)), y = norm(cross(z, side)), x = cross(y, z), r = max(0.002, q[3]) * (1 + (this.rnd() - 0.5) * rough); return cut.map(([a, k]) => add(add(q, x, cos(a) * r * k * flat), y, sin(a) * r * k)); });
    let L = 0; for (let j = 0; j < steps; j++) { const u0 = j / steps, u1 = (j + 1) / steps, dl = hypot(...add(rings[j + 1][0], rings[j][0], -1)); for (let i = 0; i < sides; i++) { const k = (i + 1) % sides, q = [rings[j][i], rings[j][k], rings[j + 1][k], rings[j + 1][i]], nn = norm(cross(add(q[2], q[0], -1), add(q[3], q[1], -1))), c = at((u0 + u1) / 2), out = add(mix(q[0], q[2], 0.5), c, -1), s = nn[0] * out[0] + nn[1] * out[1] + nn[2] * out[2] < 0 ? -1 : 1, nr = nn.map(v => v * s), id = q.map((p, m) => { const u = m < 2 ? u0 : u1; return this.vert(p, nr, [i * 0.21 + (m === 1 || m === 2 ? 0.2 : 0), (L + (m < 2 ? 0 : dl)) * 0.9], [0.3, u, 0.5], STEEL + 32 * ICE, 0.35 + 0.65 * min(1, u * 3), [bone, 0, 0]); }); s > 0 ? this.t.push(id[0], id[1], id[2], id[0], id[2], id[3]) : this.t.push(id[0], id[2], id[1], id[0], id[3], id[2]); } L += dl; }
  }
  pack(name) {
    const n = this.v.length, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let us = 1; for (const v of this.v) { for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], v.p[k]); hi[k] = max(hi[k], v.p[k]); } us = max(us, abs(v.uv[0]), abs(v.uv[1])); }
    const c = lo.map((v, k) => (v + hi[k]) / 2), s = max(...hi.map((v, k) => v - lo[k])) / 2, P = new Int16Array(n * 4), N = new Int8Array(n * 4), T = new Int16Array(n * 2), C = new Uint8Array(n * 4), B = new Uint8Array(n * 4), W = new Uint8Array(n * 4);
    this.v.forEach((v, i) => { for (let k = 0; k < 3; k++) { P[i * 4 + k] = round((v.p[k] - c[k]) / s * 32767); N[i * 4 + k] = round(v.n[k] * 124); C[i * 4 + k] = clamp(round(v.tint[k] * 127.5), 0, 255); B[i * 4 + k] = v.b[k]; W[i * 4 + k] = round(v.w[k] * 255); } N[i * 4 + 3] = round(v.ao * 124); T[i * 2] = round(v.uv[0] / us * 32767); T[i * 2 + 1] = round(v.uv[1] / us * 32767); C[i * 4 + 3] = v.code; });
    const g = new THREE.BufferGeometry(), at = (k, a, m, nz) => g.setAttribute(k, new THREE.BufferAttribute(a, m, nz)); at('position', P, 4, true); at('normal', N, 4, true); at('uv', T, 2, true); at('aCol', C, 4, false); at('aB', B, 4, false); at('aW', W, 4, true);
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(this.t), 1)); g.fit = new THREE.Vector4(...c, s); g.us = us; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...c), s * 1.74); A.mesh[name] = g;
  }
}
// The stock dragon, corner by corner. edit may change a corner, or return false to leave it out
function dragon(m, edit) {
  const g = A.mesh.dragon, raw = k => (g.attributes[k].data || g.attributes[k]).array, P = raw('position'), N = raw('normal'), T = raw('uv'), C = raw('aCol'), B = raw('aB'), W = raw('aW'), F = g.fit, map = new Int32Array(P.length / 4).fill(-1);
  for (let i = 0; i < map.length; i++) { const q = i * 4, w = W[q] + W[q + 1] + W[q + 2], v = { p: [0, 1, 2].map(k => P[q + k] / 32767 * F.w + [F.x, F.y, F.z][k]), n: [0, 1, 2].map(k => N[q + k] / 124), uv: [T[i * 2] / 32767 * g.us, T[i * 2 + 1] / 32767 * g.us], tint: [0, 1, 2].map(k => C[q + k] / 127.5), code: C[q + 3], ao: N[q + 3] / 124, b: [B[q], B[q + 1], B[q + 2]], w: [W[q] / w, W[q + 1] / w, W[q + 2] / w] }; if (edit(v, v.code & 31, v.code >> 5) !== false) map[i] = m.v.push(v) - 1; }
  const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const a = map[ix[i]], b = map[ix[i + 1]], c = map[ix[i + 2]]; if (a >= 0 && b >= 0 && c >= 0) m.t.push(a, b, c); }
}
const SPINE = [[0, 1.12, -3.35, 0.24], [0, 0.98, -2.7, 0.27], [0, 0.6, -2.0, 0.36], [0, 0.2, -1.3, 0.62], [0, 0.02, -0.3, 0.78], [0, 0.05, 0.75, 0.58], [0, 0.12, 1.65, 0.4], [0, 0.14, 2.6, 0.28], [0, 0.13, 3.6, 0.19], [0, 0.15, 4.6, 0.11], [0, 0.2, 5.7, 0.03]], spine = z => { let k = 0; while (k < 9 && z > SPINE[k + 1][2]) k++; return { k, p: mix(SPINE[k], SPINE[k + 1], clamp((z - SPINE[k][2]) / (SPINE[k + 1][2] - SPINE[k][2]), 0, 1)) }; };
const HEAD = 10, JAW = 11;
// a longer, narrower skull with the brow pulled down over the eyes. Everything on the head goes through here so horns and teeth stay seated.
const skull = p => { const f = clamp((-3.75 - p[2]) / 1.1, 0, 1); return [p[0] * lerp(1.04, 0.74, f), p[1] - 0.05 * f * f - (p[1] > 1.2 ? 0.05 * f : 0), p[2] - f * 0.34]; };

function elder() {
  const m = new Kit(77), rnd = m.rnd, j = k => (rnd() - 0.5) * k;
  dragon(m, (v, layer, flag) => {
    const b = v.b[0], tooth = v.tint[0] > 0.8; if (layer === BONE && !flag && !tooth && b < 12) return false;      // the stock horns and spines make way for ice
    if (layer === BONE && !flag) { if (tooth) v.tint = [1, 0.8, 0]; else { v.code = STEEL + 32 * ICE; v.tint = [0.3, 0.55, 0.5]; } } else if (layer === LEATHER) v.code = LEATHER + 32 * VEIL; else if (layer === SCALES && !flag) v.code = SCALES + 32 * HIDE;
    if (b === HEAD || b === JAW) { const f = clamp((-4.42 - v.p[2]) / 0.3, 0, 1); if (f > 0 && v.code === SCALES + 32 * HIDE) v.tint[0] = 1 + f; v.p = skull(v.p); }
  });
  // the ridge: plates that overlap like shingles, tallest over the shoulders, dying away down the tail
  for (let i = 0; i < 25; i++) { const z = -3.05 + i * 0.325, { k, p } = spine(z), h = (0.2 + 0.5 * exp(-(((z + 0.7) / 1.25) ** 2)) + (z > 0 ? 0.14 * clamp(1 - z / 5, 0, 1) : 0.05)) * (0.88 + rnd() * 0.24), y = p[1] + p[3] * 0.8, x = j(0.05); m.horn([[x, y - 0.06, z - 0.02, 0.09 + h * 0.2], [x, y + h * 0.42, z + h * 0.35, 0.075 + h * 0.15], [x * 1.5, y + h * 0.8, z + h * 0.95, 0.04 + h * 0.07], [x * 2, y + h * 0.98, z + h * 1.65, 0]], k, { flat: 0.3, sides: 6, steps: 5 }); }
  for (const s of [1, -1]) {
    const X = (x, y, z, r) => [s * x, y, z, r], H = q => q.map(([x, y, z, r]) => [...skull([x, y, z]), r]);
    // horns sweep back off the skull and level out along the neck
    m.horn(H([X(0.17, 1.33, -3.62, 0.13), X(0.29, 1.58, -3.2, 0.12), X(0.42, 1.74, -2.6, 0.092), X(0.49, 1.73, -1.95, 0.055), X(0.45, 1.8, -1.35, 0)]), HEAD, { steps: 10, rough: 0.12 });
    m.horn(H([X(0.27, 1.2, -3.5, 0.09), X(0.45, 1.3, -3.12, 0.078), X(0.58, 1.28, -2.65, 0.05), X(0.6, 1.3, -2.15, 0)]), HEAD, { steps: 8 });
    m.horn(H([X(0.28, 1.06, -3.55, 0.07), X(0.42, 1.02, -3.25, 0.056), X(0.52, 0.94, -2.88, 0.03), X(0.53, 0.93, -2.6, 0)]), HEAD, { steps: 6 });
    m.horn(H([X(0.2, 1.33, -4.02, 0.05), X(0.26, 1.42, -3.82, 0.052), X(0.31, 1.47, -3.55, 0.03), X(0.32, 1.52, -3.3, 0)]), HEAD, { steps: 5 });      // brow
    for (let i = 0; i < 3; i++) m.horn(H([X(0.22 - i * 0.03, 0.93, -3.6 - i * 0.27, 0.042), X(0.25 - i * 0.03, 0.84, -3.48 - i * 0.27, 0.036), X(0.27 - i * 0.03, 0.74 + i * 0.02, -3.28 - i * 0.25, 0)]), JAW, { steps: 4, sides: 5 });
    // smaller scutes beside the ridge, lying close to the hide, and plate over the shoulder
    for (let i = 0; i < 9; i++) { const z = -1.75 + i * 0.4, { k, p } = spine(z), h = 0.32 - abs(i - 2.5) * 0.026, a = 0.62 + j(0.1), x = sin(a) * p[3] * 0.92, y = p[1] + cos(a) * p[3] * 0.92; m.horn([X(x, y - 0.04, z, 0.075), X(x * 1.1, y + h * 0.3, z + h * 0.55, 0.06), X(x * 1.14, y + h * 0.42, z + h * 1.35, 0)], k, { flat: 0.55, sides: 5, steps: 4 }); }
    const W = s > 0 ? 12 : 18; for (let i = 0; i < 4; i++) { const x = 0.72 + i * 0.3, y = 0.68 + i * 0.1, h = 0.42 - i * 0.06; m.horn([X(x, y - 0.03, -1.0, 0.1 - i * 0.012), X(x + 0.05, y + h * 0.45, -0.82, 0.085 - i * 0.012), X(x + 0.12, y + h * 0.62, -0.62 + h * 0.5, 0)], W, { flat: 0.6, sides: 5, steps: 4 }); }
    m.horn([X(2.06, 1.0, -0.94, 0.08), X(2.12, 1.14, -0.68, 0.065), X(2.12, 1.18, -0.3, 0)], W, { steps: 5 }); m.horn([X(3.36, 0.96, -1.72, 0.085), X(3.5, 1.12, -2.05, 0.075), X(3.5, 1.1, -2.45, 0.04), X(3.4, 0.98, -2.72, 0)], W + 1, { steps: 7 });      // elbow spur and thumb claw
    for (const [b, z] of [[24, -1.0], [30, 0.85]]) m.horn([X(0.84, -0.6, z, 0.07), X(0.88, -0.52, z + 0.24, 0.055), X(0.9, -0.36, z + 0.52, 0)], b + (s < 0 ? 3 : 0), { steps: 5 });
    // the tail ends in a pair of long blades
    m.horn([X(0.02, 0.18, 4.95, 0.08), X(0.24, 0.2, 5.35, 0.13), X(0.36, 0.22, 5.95, 0.1), X(0.2, 0.26, 6.75, 0)], 9, { flat: 0.3, steps: 7, side: [0, 1, 0] }); m.horn([X(0.03, 0.17, 4.5, 0.05), X(0.16, 0.18, 4.75, 0.06), X(0.24, 0.2, 5.1, 0)], 9, { flat: 0.35, steps: 5, side: [0, 1, 0] });
  }
  m.pack('frost');
}
// Ice breaking the surface: all of it leaning the way the attack runs, big slabs in the middle, splinters and rubble at the foot
function upheaval() {
  const m = new Kit(31), r = m.rnd, grow = (x, z, h, w, lean) => m.horn([[x, -0.35, z, w], [x + lean[0] * 0.3, h * 0.3, z + lean[1] * 0.3, w * 0.92], [x + lean[0] * 0.75, h * 0.72, z + lean[1] * 0.75, w * 0.55], [x + lean[0], h, z + lean[1], 0]], 0, { sides: 5 + (r() * 2 | 0), steps: 4, rough: 0.22, flat: 0.72, side: norm([r() - 0.5, 0, r() - 0.5]) });
  grow(0, 0.05, 2.1, 0.5, [0.12, 0.75]); grow(-0.45, 0.12, 1.4, 0.38, [-0.35, 0.55]); grow(0.48, -0.05, 1.65, 0.4, [0.4, 0.5]); grow(0.1, -0.45, 1.05, 0.36, [0.05, 0.25]); for (let i = 0; i < 13; i++) { const a = r() * TAU, d = 0.55 + r() * 0.6; grow(cos(a) * d, sin(a) * d, 0.2 + r() * 0.55, 0.13 + r() * 0.13, [cos(a) * 0.3, sin(a) * 0.3 + 0.18]); }
  m.pack('icebreak');
}
export function sculptFrost() { if (A.mesh.frost) return; A.meta.rigs.frost = A.meta.rigs.dragon; A.meta.rigs.icebreak = [[[0, 0, 0], [0, 1, 0], [0, 0, 1]]]; elder(); upheaval(); }

/* ---------- its cold, and the ice it raises ---------- */
const SKIN = [[0.1, 0.165, 0.25], [0.38, 0.47, 0.56], [0.05, 0.09, 0.155], [0.3, 0.72, 1]], CHIP = [0.4, 0.62, 0.78], MIST = [0.62, 0.72, 0.82];
export class Frost {
  constructor(view, Batch) { this.v = view; this.up = []; this.ice = new Batch('icebreak', 12, view.scene, view.dyn.scene); }
  clear() { this.up.length = 0; }
  spike(x, y, z) {
    const f = this.v.fx, q = [...this.v.enemies.values()].find(e => e.k === 'frost'), yaw = q ? Math.atan2(x - q.x, z - q.z) : R() * TAU; const size=.82+R()*.3;
    const s=__ZENITH__?iceScale(x,y,z,size,this.v.mask,raycast):size;
    if (this.up.length > 11) this.up.shift();
    if(s>.02)this.up.push({x,y,z,t:0,yaw:yaw+(R()-.5)*.5,s});
    f.burst(x, y + 0.4, z, LOW ? 6 : 16, 6.5, lit(CHIP, x, y + 1, z), 0.09, 0.8, { grav: 14, kind: SPARK, glow: 0 }); f.burst(x, y + 0.25, z, LOW ? 3 : 6, 2, lit(MIST, x, y + 1, z), 0.9, 1.1, { grow: 1.5, alpha: 0.35, kind: SMOKE, glow: 0, drag: 2.4 });
  }
  frame(dt) {
    const B = this.ice, v = this.v; B.begin();
    this.up = this.up.filter(q => { q.t += dt; const u = min(1, q.t / 0.11), rise = u < 1 ? u * u * (3 - 2 * u) : 1, gone = clamp((q.t - 1.1) / 0.7, 0, 1), y = __ZENITH__ ? q.y : q.y - (1 - rise) * 2.2 - gone * gone * 2.2, height = __ZENITH__ ? max(.001,q.s*rise*(1-gone*gone)) : q.s, r = B.row(SKIN[0], SKIN[1], SKIN[2], SKIN[3], 0, 0.7, 0); if (r >= 0) B.bone(r, 0, [q.x, y, q.z], [q.x, y + height, q.z], [sin(q.yaw), 0, cos(q.yaw)], q.s); return q.t < 1.8; }); B.end();
    // cold air rolls off the wings and out of the jaws, and sinks
    for (const q of v.enemies.values()) if (q.k === 'frost' && q.P) { if (R() < dt * (LOW ? 5 : 14)) { const w = q.P.wing[R() * 2 | 0], p = w.t[R() * 3 | 0], u = 0.4 + R() * 0.6, x = lerp(w.w[0], p[0], u), y = lerp(w.w[1], p[1], u), z = lerp(w.w[2], p[2], u); v.fx.add(x, y, z, 0, -0.7, 0, lit(MIST, x, y, z), 0.9, 1.8, { glow: 0, grow: 1.4, alpha: 0.13, kind: SMOKE, drag: 1 }); } if (R() < dt * (LOW ? 3 : 8)) { const h = q.P.head; v.fx.add(h[0], h[1] - 0.3, h[2], 0, -0.9, 0, lit(MIST, ...h), 0.4, 1.3, { glow: 0, grow: 1.1, alpha: 0.2, kind: SMOKE, drag: 1.5 }); } }
  }
}
export { SKIN as FROST_SKIN };
