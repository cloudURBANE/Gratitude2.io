// Offline modelling kit: smooth sculpting with distance fields, scanned model import, tubes and boxes.
import * as THREE from 'three';
import { MeshoptSimplifier as MS } from 'meshoptimizer';
import { readFileSync } from 'node:fs';
await MS.ready;
export const L = { sand: 0, crack: 1, cliff: 2, block: 3, plaster: 4, wood: 5, rust: 6, floor: 7, cloth: 8, leather: 9, scales: 10, steel: 11, cactus: 12, bone: 13, pistol: 14, rifle: 15, rifle2: 16, katana: 17, barrel: 18, drift: 19, chest: 20, rock: 21, milcrate: 22, trunk: 23 };
export const GLOW = 1, TEAM = 2, LAMP = 3, PAINT = 4;     // flags: creature glow colour, player colour, emits its own tint, keeps its own tint whatever the creature's palette
export const TILE = [3.2, 2.6, 6, 3, 3.2, 1.7, 2, 3.4, 0.4, 0.6, 0.34, 0.28, 0.24, 0.8]; TILE[21] = 3.4;
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
// value noise, 3D
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise3(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const l = (a, b, t) => a + (b - a) * t, H = (a, b, c) => hash(i + a, j + b, k + c); return l(l(l(H(0, 0, 0), H(1, 0, 0), u), l(H(0, 1, 0), H(1, 1, 0), u), v), l(l(H(0, 0, 1), H(1, 0, 1), u), l(H(0, 1, 1), H(1, 1, 1), u), v), w) * 2 - 1; }
export const fbm = (x, y, z, n = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < n; i++) { s += a * noise3(x * f, y * f, z * f); a *= 0.5; f *= 2.03; } return s; };

/* A mesh is a list of corners grouped in triangles; shared corners are merged when it is packed. */
export class Mesh {
  constructor() { this.v = []; this.t = []; }
  vert(p, n, uv, tint = [1, 1, 1], layer = 0, o = {}) { this.v.push({ p, n, uv, tint, layer, flag: o.flag || 0, ao: o.ao ?? 1, b: o.b || [0, 0, 0], w: o.w || [1, 0, 0] }); return this.v.length - 1; }
  tri(a, b, c) { this.t.push(a, b, c); }
  add(m, xf, o = {}) {                                     // xf: THREE.Matrix4
    const base = this.v.length, N = xf && new THREE.Matrix3().getNormalMatrix(xf), q = new THREE.Vector3(), flip = xf && xf.determinant() < 0;
    for (const v of m.v) { let p = v.p, n = v.n; if (xf) { p = q.set(...p).applyMatrix4(xf).toArray(); n = q.set(...n).applyMatrix3(N).normalize().toArray(); } this.v.push({ ...v, p, n, tint: o.tint ? v.tint.map((c, i) => c * o.tint[i]) : v.tint, b: o.bone === undefined ? v.b : [o.bone, 0, 0], w: o.bone === undefined ? v.w : [1, 0, 0], layer: o.layer ?? v.layer, flag: o.flag ?? v.flag }); }
    for (let i = 0; i < m.t.length; i += 3) flip ? this.t.push(base + m.t[i], base + m.t[i + 2], base + m.t[i + 1]) : this.t.push(base + m.t[i], base + m.t[i + 1], base + m.t[i + 2]); return this;
  }
  // three.js geometry with box-projected texture coordinates in metres
  geom(g, layer, tint = [1, 1, 1], xf, o = {}) {
    if (g.index) g = g.toNonIndexed(); if (xf) g.applyMatrix4(xf); const P = g.attributes.position, N = g.attributes.normal, s = 1 / (o.tile || TILE[layer]), col = typeof tint === 'function' ? tint : () => tint;
    for (let i = 0; i < P.count; i += 3) { const p = [0, 1, 2].map(k => [P.getX(i + k), P.getY(i + k), P.getZ(i + k)]), n = [0, 1, 2].map(k => [N.getX(i + k), N.getY(i + k), N.getZ(i + k)]), f = V.cross(V.sub(p[1], p[0]), V.sub(p[2], p[0])); if (V.len(f) < 1e-12) continue; this.tri(...p.map((q, k) => this.vert(q, n[k], boxUV(q, f, s, o), col(q, n[k]), layer, o))); } return this;
  }
  box(w, h, d, layer, tint, at = [0, 0, 0], rot = [0, 0, 0], o = {}) { return this.geom(o.bevel ? bevelBox(w, h, d, o.bevel) : new THREE.BoxGeometry(w, h, d, o.seg?.[0] || 1, o.seg?.[1] || 1, o.seg?.[2] || 1), layer, tint, xform(at, rot), { ...o, local: o.local }); }
  cyl(r0, r1, h, layer, tint, at = [0, 0, 0], rot = [0, 0, 0], seg = 12, o = {}) { return this.geom(new THREE.CylinderGeometry(r1, r0, h, seg, o.rows || 1), layer, tint, xform(at, rot), o); }
  // revolve [radius, along] about the barrel axis, front is -z
  lathe(pts, layer, tint, at = [0, 0, 0], seg = 14, o = {}) { return this.geom(creased(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), 0.7), layer, tint, xform(at, [-Math.PI / 2, 0, 0]), o); }
  // side profile [z, y] extruded across x with a small bevel, so metal edges catch the light
  profile(pts, width, layer, tint, o = {}) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); for (const h of o.holes || []) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1])))); const b = o.bevel ?? 0.0018, g = new THREE.ExtrudeGeometry(s, { depth: width - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -(width - 2 * b) / 2); g.rotateY(-Math.PI / 2); g.translate(o.x || 0, 0, 0); return this.geom(g, layer, tint, o.xf, o); }
  // smooth tapering tube through [x,y,z,r]; u wraps around, v runs along
  tube(pts, layer, tint, { seg = 8, flag, bones, tile, cap = true, around, flat = 1, up } = {}) {
    const s = 1 / (tile || TILE[layer]), col = typeof tint === 'function' ? tint : () => tint; let along = 0, side = null; const rings = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = V.norm(V.sub(b, a)); side = side ? V.norm(V.sub(side, V.mul(t, V.dot(side, t)))) : V.norm(V.cross(t, up || (Math.abs(t[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]))); const u = V.cross(side, t); if (i) along += V.len(V.sub(p, pts[i - 1])); const wr = around || Math.max(1, Math.round(6.283 * pts[Math.min(1, pts.length - 1)][3] * s)), slope = (a[3] - b[3]) / (V.len(V.sub(b, a)) || 1);
      return Array.from({ length: seg + 1 }, (_, k) => { const g = k / seg * 6.28319, n = V.add(V.mul(side, Math.cos(g)), V.mul(u, Math.sin(g) * flat)), q = V.add(p, V.mul(n, p[3])); return this.vert(q, V.norm(V.add(V.norm(n), V.mul(t, slope))), [k / seg * wr, along * s], col(q, n), layer, { flag, ...(bones?.[i] || {}) }); });
    });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) { this.tri(rings[i][k], rings[i + 1][k + 1], rings[i][k + 1]); this.tri(rings[i][k], rings[i + 1][k], rings[i + 1][k + 1]); }
    if (cap) for (const e of [0, rings.length - 1]) { if (pts[e][3] < 0.004) continue; const t = V.norm(V.sub(pts[e], pts[e ? e - 1 : 1])), c = this.vert(pts[e].slice(0, 3), t, [0.5, 0.5], col(pts[e], t), layer, { flag, ...(bones?.[e] || {}) }); for (let k = 0; k < seg; k++) { const f = r => this.vert(this.v[r].p, t, [0.5 + Math.cos(k) * 0.1, 0.5 + Math.sin(k) * 0.1], this.v[r].tint, layer, { flag, ...(bones?.[e] || {}) }), A = f(rings[e][k]), B = f(rings[e][k + 1]); e ? this.tri(c, A, B) : this.tri(c, B, A); } }
    return this;
  }
  get tris() { return this.t.length / 3; }
}
export const xform = (at = [0, 0, 0], rot = [0, 0, 0], s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YXZ')), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
function boxUV(p, f, s, o) { const a = f.map(Math.abs), k = o.long; if (k) { const [q, w] = k === 'x' ? [p[0], a[1] > a[2] ? p[2] : p[1]] : k === 'z' ? [p[2], a[0] > a[1] ? p[1] : p[0]] : [p[1], a[0] > a[2] ? p[2] : p[0]]; return [q * s + (o.du || 0), w * s + (o.dv || 0)]; } return a[1] >= a[0] && a[1] >= a[2] ? [p[0] * s, -p[2] * s] : a[0] >= a[2] ? [(f[0] > 0 ? -p[2] : p[2]) * s, p[1] * s] : [(f[2] > 0 ? p[0] : -p[0]) * s, p[1] * s]; }
function bevelBox(w, h, d, b) { const s = new THREE.Shape([[-w / 2 + b, -h / 2 + b], [w / 2 - b, -h / 2 + b], [w / 2 - b, h / 2 - b], [-w / 2 + b, h / 2 - b]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1 }); g.translate(0, 0, -d / 2 + b); return g; }
// average normals across soft edges, keep hard edges crisp
function creased(g, dot) { g = g.toNonIndexed(); const P = g.attributes.position, F = [], at = new Map(), key = i => [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 1e5)).join(); for (let i = 0; i < P.count; i += 3) { const p = [0, 1, 2].map(k => [P.getX(i + k), P.getY(i + k), P.getZ(i + k)]), n = V.norm(V.cross(V.sub(p[1], p[0]), V.sub(p[2], p[0]))); for (let k = 0; k < 3; k++) { F[i + k] = n; const q = key(i + k); at.has(q) ? at.get(q).push(i + k) : at.set(q, [i + k]); } } const N = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { let s = [0, 0, 0]; for (const j of at.get(key(i))) if (V.dot(F[i], F[j]) > dot) s = V.add(s, F[j]); N.set(V.norm(s), i * 3); } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g; }

/* ---------- sculpting ---------- */
// part: { a, b, ra, rb } round cone, or { c, r:[x,y,z], rot } ellipsoid. bone, k (blend), layer, tint, cut (carve away)
const parts = p => { if (p.a) { p.d = V.sub(p.b, p.a); p.L2 = V.dot(p.d, p.d) || 1e-9; p.L = Math.sqrt(p.L2); } else { p.m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(p.rot || [0, 0, 0]), 'YXZ')).invert().elements; } return p; };
function dist(p, x, y, z) {
  if (p.a) { const px = x - p.a[0], py = y - p.a[1], pz = z - p.a[2], t = clamp((px * p.d[0] + py * p.d[1] + pz * p.d[2]) / p.L2); return Math.hypot(px - p.d[0] * t, (py - p.d[1] * t), pz - p.d[2] * t) - (p.ra + (p.rb - p.ra) * t); }
  const X = x - p.c[0], Y = y - p.c[1], Z = z - p.c[2], m = p.m, u = (m[0] * X + m[4] * Y + m[8] * Z) / p.r[0], v = (m[1] * X + m[5] * Y + m[9] * Z) / p.r[1], w = (m[2] * X + m[6] * Y + m[10] * Z) / p.r[2], l = Math.hypot(u, v, w); if (l < 1e-6) return -Math.min(...p.r); const g = Math.hypot(u / p.r[0], v / p.r[1], w / p.r[2]); return l * (l - 1) / g;
}
export function sculpt(list, { cell, tris, detail, pad = 0.12, color, bones, soft = 0.05, uv, err = 1, wide = 0, tile = 0 }) {
  list = list.map(p => parts({ k: 0.04, bone: 0, layer: L.scales, ...p })); const solid = list.filter(p => !p.cut), cuts = list.filter(p => p.cut);
  // Big sculptures ask only the parts within reach of a spot: they are sorted into squares seen from above
  const near = new Map(), SQ = 3, pool = !wide ? null : (x, z) => { const i = Math.floor(x / SQ), j = Math.floor(z / SQ), k = i * 8192 + j; let l = near.get(k); if (!l) near.set(k, l = solid.filter(p => { const R = p.a ? Math.max(p.ra, p.rb) : Math.max(...p.r), A = p.a || p.c, b = p.b || p.c, X = (i + 0.5) * SQ, Z = (j + 0.5) * SQ, m = R + SQ * 0.71 + wide; return X > Math.min(A[0], b[0]) - m && X < Math.max(A[0], b[0]) + m && Z > Math.min(A[2], b[2]) - m && Z < Math.max(A[2], b[2]) + m; })); return l; };
  const f = (x, y, z) => { let d = wide || 1e9; for (const p of pool ? pool(x, z) : solid) { const e = dist(p, x, y, z), k = p.k; if (e > d + k) continue; const h = clamp(0.5 + 0.5 * (d - e) / k); d = d * (1 - h) + e * h - k * h * (1 - h); } for (const p of cuts) { const e = -dist(p, x, y, z), k = p.k, h = clamp(0.5 - 0.5 * (d - e) / k); d = d * (1 - h) + e * h + k * h * (1 - h); } return detail ? d - detail(x, y, z, d) : d; };
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of solid) for (let i = 0; i < 3; i++) { const R = p.a ? Math.max(p.ra, p.rb) : Math.max(...p.r); lo[i] = Math.min(lo[i], (p.a ? Math.min(p.a[i], p.b[i]) : p.c[i]) - R - pad); hi[i] = Math.max(hi[i], (p.a ? Math.max(p.a[i], p.b[i]) : p.c[i]) + R + pad); }
  const [nx, ny, nz] = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell) + 1), D = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => i + nx * (j + ny * k), B = 4;
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) { const c = f(lo[0] + (I + B / 2) * cell, lo[1] + (J + B / 2) * cell, lo[2] + (K + B / 2) * cell), far = Math.abs(c) > cell * B * 1.5; for (let k = K; k < Math.min(nz, K + B); k++) for (let j = J; j < Math.min(ny, J + B); j++) for (let i = I; i < Math.min(nx, I + B); i++) D[at(i, j, k)] = far ? c : f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell); }
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], idx = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0, s = [0, 0, 0], n = 0; const c = []; for (let q = 0; q < 8; q++) { const d = D[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; c.push(d); if (d < 0) mask |= 1 << q; } if (!mask || mask === 255) continue;
    for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); for (let q = 0; q < 3; q++) { const A = a >> q & 1, Bq = b >> q & 1; s[q] += A + (Bq - A) * t; } n++; }
    id[at(i, j, k)] = P.length; P.push([lo[0] + (i + s[0] / n) * cell, lo[1] + (j + s[1] / n) * cell, lo[2] + (k + s[2] / n) * cell]);
  }
  const st = [1, nx, nx * ny]; for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const c = at(i, j, k), a = D[c] < 0; for (let q = 0; q < 3; q++) { if (a === D[c + st[q]] < 0) continue; const u = st[(q + 1) % 3], v = st[(q + 2) % 3], A = id[c], X = id[c - u], Y = id[c - u - v], Z = id[c - v]; if (A < 0 || X < 0 || Y < 0 || Z < 0) continue; a ? idx.push(A, X, Y, A, Y, Z) : idx.push(A, Y, X, A, Z, Y); } }
  const h = cell * 0.35, grad = p => V.norm([f(p[0] + h, p[1], p[2]) - f(p[0] - h, p[1], p[2]), f(p[0], p[1] + h, p[2]) - f(p[0], p[1] - h, p[2]), f(p[0], p[1], p[2] + h) - f(p[0], p[1], p[2] - h)]);
  for (let i = 0; i < P.length; i++) for (let r = 0; r < 2; r++) { const n = grad(P[i]), d = clamp(f(...P[i]), -cell / 2, cell / 2); P[i] = V.sub(P[i], V.mul(n, d)); }
  const pos = new Float32Array(P.flat()), nor = new Float32Array(P.flatMap(grad)), I = new Uint32Array(idx), target = Math.min(I.length, tris * 3), [out, e] = MS.simplifyWithAttributes(I, pos, 3, nor, 3, [0.5, 0.5, 0.5], null, target, err, []);
  const used = [...new Set(out)], map = new Map(used.map((v, i) => [v, i])), verts = used.map(v => {
    const p = P[v], n = grad(p); const own = pool ? pool(p[0], p[2]) : solid; let best = own[0] || solid[0], bd = 1e9; const W = new Map(); for (const q of own) { const d = dist(q, ...p); if (d < bd) { bd = d; best = q; } } for (const q of own) { const w = Math.exp(-(dist(q, ...p) - bd) / (q.soft || soft)); if (w > 0.02) for (const [b, k] of typeof q.bone === 'number' ? [[q.bone, 1]] : q.bone) W.set(b, Math.max(W.get(b) || 0, w * k)); }
    const top = [...W].sort((a, b) => b[1] - a[1]).slice(0, 3); while (top.length < 3) top.push([0, 0]); const S = top.reduce((a, b) => a + b[1], 0); let ao = 0; for (let i = 1; i <= 4; i++) { const r = i * cell * 1.6; ao += Math.max(0, r - f(p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r)) / r / i; }
    return { p, n, part: best, ao: clamp(1 - ao * 0.5, 0.25, 1), b: top.map(t => t[0]), w: top.map(t => t[1] / S) };
  });
  const m = new Mesh(), seen = new Map(), corner = (v, uvc, key, part) => { const K = v + '|' + key; if (seen.has(K)) return seen.get(K); const q = verts[v], c = color ? color(q.p, q.n, part, q.ao) : part.tint || [1, 1, 1], r = m.vert(q.p, q.n, uvc, c, part.layer, { flag: part.flag, ao: q.ao, b: q.b, w: q.w }); seen.set(K, r); return r; };
  for (let i = 0; i < out.length; i += 3) {
    const t = [out[i], out[i + 1], out[i + 2]].map(v => map.get(v)), own = verts[t[0]].part, bn = bones && bones[typeof own.bone === 'number' ? own.bone : own.bone[0][0]];
    if (!bn || uv === 'box') { const fn = V.cross(V.sub(verts[t[1]].p, verts[t[0]].p), V.sub(verts[t[2]].p, verts[t[0]].p)), a = fn.map(Math.abs), ax = a[1] > a[0] && a[1] > a[2] ? 1 : a[0] > a[2] ? 0 : 2, part = ax === 1 && own.lid ? own.lid : own; m.tri(...t.map(v => corner(v, boxUV(verts[v].p, fn, 1 / (tile || TILE[part.layer]), {}), 'x' + ax + (fn[ax] > 0) + part.layer, part))); continue; }
    const part = own, ax = V.norm(V.sub(bn.b, bn.a)), sx = V.norm(V.cross(bn.up, ax)), uy = V.cross(ax, sx), T = (bn.tile || 1) * TILE[part.layer], wr = Math.max(1, Math.round((bn.wrap || 0.6) / T)), g = t.map(v => { const q = V.sub(verts[v].p, bn.a); return [Math.atan2(V.dot(q, sx), V.dot(q, uy)) / 6.28319, V.dot(q, ax)]; });
    for (const k of [1, 2]) g[k][0] -= Math.round(g[k][0] - g[0][0]); m.tri(...t.map((v, k) => corner(v, [g[k][0] * wr, ((bn.at || 0) + g[k][1]) / T], [part.bone, part.layer, Math.round(g[k][0] * 64)].join(), part)));
  }
  void e; return m;
}
export const mirror = list => list.flatMap(p => { if (!p.lr) return [p]; const f = v => v && [-v[0], v[1], v[2]], B = p.lr === true ? 0 : p.lr, sw = b => typeof b === 'number' ? b + B : b.map(([i, w]) => [i + B, w]); return [p, { ...p, a: f(p.a), b: f(p.b), c: f(p.c), rot: p.rot && [p.rot[0], -p.rot[1], -p.rot[2]], bone: sw(p.bone || 0) }]; });

/* ---------- scanned models ---------- */
export function gltf(dir, name, pick, layers, tris, xf, tint = [1, 1, 1], err = 1) {
  const g = JSON.parse(readFileSync(`${dir}/${name}/model.gltf`)), bin = g.buffers.map(b => readFileSync(`${dir}/${name}/${b.uri}`)), T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }, S = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const acc = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], n = S[a.type], C = T[a.componentType], out = new C(a.count * n), st = v.byteStride || n * C.BYTES_PER_ELEMENT, b = bin[v.buffer], o = (v.byteOffset || 0) + (a.byteOffset || 0), dv = new DataView(b.buffer, b.byteOffset); for (let k = 0; k < a.count; k++) for (let j = 0; j < n; j++) { const q = o + k * st + j * C.BYTES_PER_ELEMENT; out[k * n + j] = C === Float32Array ? dv.getFloat32(q, true) : C === Uint32Array ? dv.getUint32(q, true) : C === Uint16Array ? dv.getUint16(q, true) : dv.getUint8(q); } return out; };
  const m = new Mesh(), jobs = []; for (const n of g.nodes) if (n.mesh !== undefined && pick.test(n.name)) for (const p of g.meshes[n.mesh].primitives) { const l = layers[g.materials[p.material].name]; if (l === undefined) continue; jobs.push({ l, P: acc(p.attributes.POSITION), N: acc(p.attributes.NORMAL), U: acc(p.attributes.TEXCOORD_0), I: new Uint32Array(acc(p.indices)), M: new THREE.Matrix4().compose(new THREE.Vector3(...(n.translation || [0, 0, 0])), new THREE.Quaternion(...(n.rotation || [0, 0, 0, 1])), new THREE.Vector3(...(n.scale || [1, 1, 1]))) }); }
  const all = jobs.reduce((a, j) => a + j.I.length, 0); for (const j of jobs) { const want = Math.max(36, Math.round(tris * 3 * j.I.length / all / 3) * 3), at = new Float32Array(j.P.length / 3 * 5); for (let i = 0; i < j.P.length / 3; i++) at.set([j.N[i * 3], j.N[i * 3 + 1], j.N[i * 3 + 2], j.U[i * 2], j.U[i * 2 + 1]], i * 5); let [out] = MS.simplifyWithAttributes(j.I, j.P, 3, at, 5, [0.4, 0.4, 0.4, 1.2, 1.2], null, Math.min(want, j.I.length), err, []); if (out.length > want * 1.5) out = MS.simplifySloppy(j.I, j.P, 3, null, want, 1)[0]; const mm = new Mesh(), map = new Map(); for (const v of out) { if (!map.has(v)) map.set(v, mm.vert([...j.P.slice(v * 3, v * 3 + 3)], [...j.N.slice(v * 3, v * 3 + 3)], [j.U[v * 2], 1 - j.U[v * 2 + 1]], tint, j.l)); mm.t.push(map.get(v)); } m.add(mm, xf ? xf.clone().multiply(j.M) : j.M); } return m;
}

/* ---------- packing ---------- */
export function pack(meshes) {
  const chunks = [], head = {}; let at = 0; const put = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = at; chunks.push(b); at += b.length; if (at % 4) { chunks.push(Buffer.alloc(4 - at % 4)); at += 4 - at % 4; } return o; };
  for (const [name, m] of Object.entries(meshes)) {
    const key = new Map(), V2 = [], ix = [], near = m.grid ? 1 / m.grid : m.fine ? 20000 : 2000; for (const i of m.t) { const v = m.v[i], k = [...v.p.map(x => Math.round(x * near)), ...v.n.map(x => Math.round(x * 60)), ...(m.nouv ? [] : v.uv.map(x => Math.round(x * 1000))), ...v.tint.map(x => Math.round(x * 100)), v.layer, v.flag, ...(m.nouv ? [Math.round(v.ao * 31)] : []), ...v.b, v.s ? Math.round(v.s * 15) : 0, ...(v.l ? v.l.map(x => Math.round(x * 16384)) : [])].join(); let q = key.get(k); if (q === undefined) { key.set(k, q = V2.length); V2.push(v); } ix.push(q); }
    let I = new Uint32Array(ix); const n = V2.length; const lo = [0, 1, 2].map(i => V2.reduce((a, v) => Math.min(a, v.p[i]), 1e9)), hi = [0, 1, 2].map(i => V2.reduce((a, v) => Math.max(a, v.p[i]), -1e9)), c = lo.map((v, i) => (v + hi[i]) / 2); let s = Math.max(...hi.map((v, i) => v - lo[i])) / 2 || 1;
    const P = new Int16Array(n * 4), N = new Int8Array(n * 4), U = new Int16Array(n * 2), C = new Uint8Array(n * 4), skin = V2.some(v => v.b.some(b => b > 0)), B = skin && new Uint8Array(n * 4), W = skin && new Uint8Array(n * 4), LM = V2.some(v => v.l) && new Uint16Array(n * 2); let us = V2.reduce((m, v) => Math.max(m, Math.abs(v.uv[0]), Math.abs(v.uv[1])), 1);
    const rough = m.grid || s > 10 ? 7 : 4, dim = s > 10 ? 15 : 31, fine = m.grid || (m.fine ? 0.00004 : s > 10 ? 0.004 : s > 2 ? 0.0015 : 0.00015), step = Math.max(1, Math.round(fine / s * 32767)), us2 = Math.max(1, Math.round(32767 / us / (s > 10 ? 180 : 700))), qn = (x, q, m) => clamp(Math.round(x / q) * q, -m, m); s *= step; us *= us2;   // drop bits nobody can see: a coarser scale, so the numbers stay small and pack tightly
    V2.forEach((v, i) => { if (v.l) { LM[i * 2] = Math.round(v.l[0] * 65535); LM[i * 2 + 1] = Math.round(v.l[1] * 65535); } if (v.s) P[i * 4 + 3] = Math.round(v.s * 15) * 2184; for (let k = 0; k < 3; k++) { P[i * 4 + k] = qn((v.p[k] - c[k]) / s * 32767, 1, 32767); N[i * 4 + k] = qn(v.n[k] * 124, m.fine ? 2 : rough, 124); C[i * 4 + k] = clamp(Math.round(v.tint[k] * 127.5 / 4) * 4, 0, 255); if (skin) { B[i * 4 + k] = v.b[k]; W[i * 4 + k] = Math.round(v.w[k] * 31) * 8; } } N[i * 4 + 3] = Math.round(v.ao * dim) * 124 / dim; U[i * 2] = qn(v.uv[0] / us * 32767, 1, 32767); U[i * 2 + 1] = qn(v.uv[1] / us * 32767, 1, 32767); C[i * 4 + 3] = v.layer | v.flag << 5; });
    if (n < 65536) I = new Uint16Array(I); head[name] = { n, i: I.length, c, s, us, r: +V2.reduce((m, v) => Math.max(m, Math.hypot(v.p[0] - c[0], v.p[1] - c[1], v.p[2] - c[2])), 0).toFixed(3), ...(m.slip && { b: [...lo, ...hi].map(v => +v.toFixed(2)) }), P: put(P), N: put(N), ...(m.nouv ? {} : { U: put(U) }), C: put(C), I: put(I), ...(skin ? { B: put(B), W: put(W) } : {}), ...(LM && { L: put(LM) }) };
  }
  return { head, bin: Buffer.concat(chunks) };
}
