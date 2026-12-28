// The five power-up pickups, about 0.7 m across, centred on the origin with their best side towards +z.
// Drawn by client/powerups.js, whose shader reads the vertex flag as a finish. Tints are plain colours, the texture layer only adds wear.
import { Mesh, L, V, sculpt, mirror, xform } from './lib.mjs';
const { sin, cos, PI, hypot, abs, max, min } = Math, Q = PI / 2, S = L.steel;
const PAINT = 0, METAL = 1, MATTE = 2, GLOW = 3, SPIN = 4;     // SPIN is added: turns about the z axis with the motor
const M = { flag: METAL }, G = { flag: GLOW }, T = { flag: MATTE }, bev = (b, o = {}) => ({ ...o, bevel: b });
const BRASS = [1, 0.74, 0.3], COPPER = [0.95, 0.5, 0.3], CHROME = [0.86, 0.88, 0.93], GUNMETAL = [0.36, 0.38, 0.43], INK = [0.1, 0.1, 0.12];

// Revolved around z with true smooth normals: rows of [radius, z, colour], a colour change or a repeated row makes a hard edge
function rev(m, rows, seg, o = {}, paint) {
  const from = m.v.length;
  const n = rows.map((r, i) => { const a = rows[i - 1] && hypot(rows[i - 1][0] - r[0], rows[i - 1][1] - r[1]) > 1e-6 ? rows[i - 1] : r, b = rows[i + 1] && hypot(rows[i + 1][0] - r[0], rows[i + 1][1] - r[1]) > 1e-6 ? rows[i + 1] : r, dr = b[0] - a[0], dz = b[1] - a[1], l = hypot(dr, dz) || 1; return [dz / l, -dr / l]; });
  for (let i = 0; i < rows.length - 1; i++) { const A = rows[i], B = rows[i + 1]; if (hypot(A[0] - B[0], A[1] - B[1]) < 1e-6) continue; for (let k = 0; k < seg; k++) {
    const c = paint?.(i, k) || B[2] || A[2], q = (R, N, u, v) => { const a = u / seg * 2 * PI; return m.vert([cos(a) * R[0], sin(a) * R[0], R[1]], [cos(a) * N[0], sin(a) * N[0], N[1]], [u / seg * 4, v / 0.28], c, S, o); }, tw = o.twist || 0;
    const a0 = q(A, n[i], k, A[1]), a1 = q(A, n[i], k + 1, A[1]), b0 = q(B, n[i + 1], k + tw, B[1]), b1 = q(B, n[i + 1], k + 1 + tw, B[1]); if (A[0] > 1e-5) m.tri(a0, a1, b1); if (B[0] > 1e-5) m.tri(a0, b1, b0);
  } } if (o.xf) for (let i = from; i < m.v.length; i++) { const v = m.v[i], q = new THREE.Vector3(...v.p).applyMatrix4(o.xf); v.p = q.toArray(); v.n = q.set(...v.n).transformDirection(o.xf).toArray(); } return m;
}
const put = (m, part, at, rot, s = 1) => m.add(part, xform(at, rot, s));
// How much sky each corner can see, by casting rays at the model itself: gives the rounds in the can and the skull's sockets their depth
function shade(m, reach = 0.3, power = 1) {
  const D = [], N = 40; for (let i = 0; i < N; i++) { const y = 1 - (i + 0.5) / N * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; D.push([cos(a) * r, y, sin(a) * r]); }
  const F = []; for (let i = 0; i < m.t.length; i += 3) { const a = m.v[m.t[i]].p, b = m.v[m.t[i + 1]].p, c = m.v[m.t[i + 2]].p; F.push([a, V.sub(b, a), V.sub(c, a)]); } const seen = new Map();
  for (const v of m.v) {
    const key = [...v.p, ...v.n].map(x => Math.round(x * 400)).join(); if (seen.has(key)) { v.ao = seen.get(key); continue; } const o = V.add(v.p, V.mul(v.n, 0.004)); let hit = 0, all = 0;
    for (const d of D) { const w = V.dot(d, v.n); if (w < 0.08) continue; all += w; for (const [a, e, f] of F) { const px = d[1] * f[2] - d[2] * f[1], py = d[2] * f[0] - d[0] * f[2], pz = d[0] * f[1] - d[1] * f[0], det = e[0] * px + e[1] * py + e[2] * pz; if (abs(det) < 1e-10) continue; const k = 1 / det, tx = o[0] - a[0], ty = o[1] - a[1], tz = o[2] - a[2], u = (tx * px + ty * py + tz * pz) * k; if (u < 0 || u > 1) continue; const qx = ty * e[2] - tz * e[1], qy = tz * e[0] - tx * e[2], qz = tx * e[1] - ty * e[0], w2 = (d[0] * qx + d[1] * qy + d[2] * qz) * k; if (w2 < 0 || u + w2 > 1) continue; const t = (f[0] * qx + f[1] * qy + f[2] * qz) * k; if (t > 0 && t < reach) { hit += w; break; } } }
    v.ao = max(0.12, (1 - hit / (all || 1)) ** power); seen.set(key, v.ao);
  } return m;
}

/* Max Ammo: an open olive can stuffed with brass, a belt of it spilling over the front */
function ammo() {
  const m = new Mesh(), OL = [0.5, 0.57, 0.28], DK = [0.33, 0.39, 0.18], YE = [1, 0.8, 0.16], w = 0.56, d = 0.3, y0 = -0.33, y1 = 0.04, h = y1 - y0, c = (y0 + y1) / 2, t = 0.018;
  for (const s of [-1, 1]) { m.box(w, h, t, S, OL, [0, c, s * (d / 2 - t / 2)]); m.box(t, h, d - 0.002, S, OL, [s * (w / 2 - t / 2), c, 0]); }
  m.box(w + 0.012, 0.03, d + 0.012, S, DK, [0, y0 + 0.015, 0]); m.box(w - 0.02, 0.01, d - 0.02, S, INK, [0, y1 - 0.17, 0]);
  for (const s of [-1, 1]) { m.box(w + 0.02, 0.026, 0.022, S, DK, [0, y1 - 0.012, s * (d / 2)], [0, 0, 0], bev(0.006)); m.box(0.022, 0.026, d, S, DK, [s * w / 2, y1 - 0.012, 0], [0, 0, 0], bev(0.006)); for (const x of [-1, 1]) m.box(0.03, h - 0.05, 0.02, S, DK, [x * (w / 2 - 0.03), c - 0.01, s * (d / 2 - 0.001)]); }
  // painted front and back: a yellow band and three fat cartridge marks
  for (const s of [-1, 1]) { m.box(w - 0.1, 0.028, 0.008, S, YE, [0, y0 + 0.055, s * (d / 2 + 0.002)]); if (s < 0) for (let i = -2; i <= 2; i++) bullet2d(m, i * 0.075, c + 0.02, s * (d / 2 + 0.002), 0.9, YE); else for (let i = -3; i < 0; i++) bullet2d(m, i * 0.066 - 0.01, c + 0.02, s * (d / 2 + 0.002), 0.9, YE); }
  // lid, swung open on its hinge at the left end
  const lid = new Mesh(); lid.box(0.3, 0.022, d + 0.03, S, OL, [0, 0, 0], [0, 0, 0], bev(0.006)); lid.box(0.22, 0.02, d - 0.08, S, DK, [0, 0.016, 0], [0, 0, 0], bev(0.008)); lid.tube([[-0.07, 0.024, 0, 0.009], [-0.06, 0.052, 0, 0.01], [0.06, 0.052, 0, 0.01], [0.07, 0.024, 0, 0.009]], S, CHROME, { seg: 5, flag: METAL, cap: false }); for (const s of [-1, 1]) lid.box(0.3, 0.03, 0.014, S, DK, [0, -0.02, s * (d / 2 + 0.008)]);
  put(m, lid, [-w / 2 - 0.045, y1 + 0.145, 0], [0, 0, 1.86]); m.cyl(0.016, 0.016, d * 0.8, S, GUNMETAL, [-w / 2 - 0.012, y1 + 0.004, 0], [Q, 0, 0], 8, M);
  m.box(0.014, 0.12, 0.07, S, CHROME, [w / 2 + 0.014, y1 - 0.05, 0], [0, 0, -0.12], bev(0.005, M)); m.box(0.02, 0.026, 0.1, S, CHROME, [w / 2 + 0.024, y1 - 0.115, 0], [0, 0, 0], bev(0.005, M));
  // cartridges: standing in the can, then a linked belt over the lip
  const shell = [[0.029, 0.17], [0.02, 0.198], [0.02, 0.212, BRASS], [0.02, 0.212, COPPER], [0.0165, 0.258, COPPER], [0, 0.3, COPPER]], cut = (rows, n) => rev(new Mesh(), rows.map(r => [r[0], r[1], r[2] || BRASS]), n, M), round = cut([[0.029, 0.1], ...shell], 7), whole = cut([[0, 0], [0.029, 0], [0.029, 0], ...shell], 7);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const a = i * 7 + j * 3, x = -0.22 + i * 0.088, z = -0.082 + j * 0.078; if (j === 2 && i > 2) continue; put(m, round, [x, y1 - 0.13 + (a * 37 % 11) * 0.0035 - (j === 2 ? 0.02 : 0), z], [-Q + (a % 5 - 2) * 0.045, 0, 0], [1.15, 1.15, 1]); }
  const path = [[0.02, -0.02], [0.062, 0.035], [0.118, 0.06], [0.172, 0.035], [0.192, -0.022], [0.196, -0.082], [0.199, -0.142], [0.204, -0.202], [0.214, -0.262]]; path.forEach(([z, y], i) => { const x = 0.125 + sin(i * 0.7) * 0.012; put(m, whole, [x - 0.115, y1 + y, z], [0, Q, 0], [1.05, 1.05, 0.95]); for (const q of [-0.07, 0.03]) rev(m, [[0.031, -0.012], [0.0345, -0.007], [0.0345, 0.007], [0.031, 0.012]].map(r => [...r, GUNMETAL]), 7, { ...M, xf: xform([x + q, y1 + y, z], [0, Q, 0]) }); });
  return shade(m, 0.22, 0.75);
}
function bullet2d(m, x, y, z, s, tint) { m.box(0.034 * s, 0.085 * s, 0.008, S, tint, [x, y - 0.03 * s, z]); m.profile([[-0.017, 0], [0.017, 0], [0.013, 0.03], [0, 0.05], [-0.013, 0.03]].map(p => [p[0] * s, p[1] * s]), 0.008, S, tint, { bevel: 0, xf: xform([x, y + 0.021 * s, z], [0, Q, 0]) }); }

/* Insta Kill: a polished silver skull, burning eyes, two crimson katanas crossed behind it */
function skull() {
  const B = { layer: L.bone, flag: METAL }, list = mirror([
    { c: [0, 0.1, -0.03], r: [0.2, 0.185, 0.215], k: 0.05 }, { c: [0, 0.13, 0.08], r: [0.165, 0.12, 0.1], k: 0.05 }, { c: [0, -0.02, 0.04], r: [0.15, 0.13, 0.13], k: 0.05 },
    { a: [0.025, 0.035, 0.192], b: [0.15, 0.092, 0.125], ra: 0.026, rb: 0.03, k: 0.03, lr: true }, { a: [0.075, -0.06, 0.165], b: [0.175, -0.045, 0.06], ra: 0.03, rb: 0.026, k: 0.025, lr: true }, { a: [0, 0.03, 0.2], b: [0, -0.03, 0.215], ra: 0.017, rb: 0.015, k: 0.025 },
    { c: [0, -0.105, 0.125], r: [0.09, 0.055, 0.075], k: 0.035 }, { a: [0.155, -0.07, 0.0], b: [0.135, -0.205, 0.045], ra: 0.024, rb: 0.028, k: 0.02, lr: true }, { a: [0.135, -0.205, 0.045], b: [0.035, -0.26, 0.15], ra: 0.029, rb: 0.036, k: 0.03, lr: true }, { a: [0.05, -0.255, 0.15], b: [-0.05, -0.255, 0.15], ra: 0.036, rb: 0.036, k: 0.03 },
    { c: [0.082, -0.004, 0.18], r: [0.062, 0.05, 0.085], rot: [0, 0, 0.4], cut: true, k: 0.012, lr: true }, { a: [0.012, -0.045, 0.22], b: [0.022, -0.078, 0.205], ra: 0.014, rb: 0.017, cut: true, k: 0.008, lr: true }, { c: [0.215, -0.01, 0.06], r: [0.045, 0.06, 0.06], cut: true, k: 0.03, lr: true }, { c: [0, -0.19, 0.03], r: [0.105, 0.05, 0.13], cut: true, k: 0.02 },
  ].map(p => ({ ...p, ...B })));
  const m = sculpt(list, { cell: 0.0115, tris: 900, err: 1, pad: 0.03, uv: 'box', color: (p, n, _, ao) => V.mul(V.mix([0.2, 0.17, 0.22], [0.95, 0.95, 1], min(1, max(0, ao * 1.9 - 0.75))), 1) });
  for (const s of [-1, 1]) { m.geom(ball(0.027), S, [1, 0.1, 0.04], xform([s * 0.08, -0.004, 0.13]), G); m.geom(new THREE.OctahedronGeometry(0.014), S, [1, 0.85, 0.5], xform([s * 0.079, -0.002, 0.148]), G); }
  const IV = [0.93, 0.92, 0.95]; for (let i = -3; i <= 3; i++) { const a = i * 0.28, x = sin(a) * 0.092, z = 0.105 + cos(a) * 0.095; m.box(0.023, 0.044, 0.02, S, IV, [x, -0.153, z], [0, a, 0], bev(0.006, M)); m.box(0.022, 0.036, 0.02, S, IV, [x * 0.98, -0.212, z - 0.004], [0, a, 0], bev(0.006, M)); }
  shade(m, 0.16, 1.2);
  // the swords
  const k = new Mesh(), n = 7, edge = [], back = []; for (let i = 0; i <= n; i++) { const u = i / n, x = u * 0.8, y = -0.07 * u * u; back.push([x, y + 0.03]); edge.push([x + (i === n ? -0.07 : 0), y - 0.031]); }
  const RED = [0.86, 0.05, 0.07], HOT = [1, 0.62, 0.58], quad = (a, b, c, d, nn, tint, o) => { const q = [a, b, c, d].map(p => k.vert(p, nn, [p[0] * 4, p[1] * 4], tint, S, o)); k.tri(q[0], q[1], q[2]); k.tri(q[0], q[2], q[3]); };
  for (let i = 0; i < n; i++) for (const s of [1, -1]) { const mid0 = [back[i][0], lerp(back[i][1], edge[i][1], 0.62), s * 0.0085], mid1 = [lerp(back[i + 1][0], edge[i + 1][0], 0.6), lerp(back[i + 1][1], edge[i + 1][1], 0.62), s * 0.0085], b0 = [...back[i], s * 0.007], b1 = [...back[i + 1], s * 0.004], e0 = [...edge[i], 0], e1 = [...edge[i + 1], 0]; if (s > 0) { quad(mid0, mid1, b1, b0, [0, 0.12, 0.99], RED, M); quad(e0, e1, mid1, mid0, [0, -0.4, 0.92], HOT, M); } else { quad(b0, b1, mid1, mid0, [0, 0.12, -0.99], RED, M); quad(mid0, mid1, e1, e0, [0, -0.4, -0.92], HOT, M); } if (s > 0) quad([...back[i], 0.007], [...back[i + 1], 0.004], [...back[i + 1], -0.004], [...back[i], -0.007], [0, 1, 0], RED, M); }
  put(k, rev(new Mesh(), [[0, -0.008], [0.046, -0.008], [0.05, 0], [0.046, 0.008], [0, 0.008]].map(r => [...r, BRASS]), 14, M), [-0.006, 0, 0], [0, Q, 0]); k.cyl(0.0185, 0.0185, 0.2, S, INK, [-0.115, 0, 0], [0, 0, Q], 8, T); for (let i = 0; i < 5; i++) k.box(0.02, 0.041, 0.041, S, [0.75, 0.06, 0.07], [-0.045 - i * 0.036, 0, 0], [0, 0, 0.5 * (i % 2 ? 1 : -1)], bev(0.008, T)); k.cyl(0.021, 0.021, 0.018, S, BRASS, [-0.222, 0, 0], [0, 0, Q], 8, M);
  const at = 0.255; m.add(k, xform([-at, -at, -0.225], [0, 0, 0.87])); m.add(k, xform([at, -at, -0.25], [0, PI, 0], 1).multiply(xform([0, 0, 0], [0, 0, 0.87]))); return m;
}
const lerp = (a, b, t) => a + (b - a) * t;
function ball(r) { return new Icosa(r, 1); }

/* Double Points: a thick coin, 2X struck in relief on both faces. The game draws two of them */
function coins() {
  const GOLD = [0.95, 0.62, 0.12], LITE = [1, 0.88, 0.5], RIM = [1, 0.7, 0.16], c = new Mesh(), r = 0.215, h = 0.042, n = 36;
  const face = [[0, h - 0.016, GOLD], [r - 0.042, h - 0.016, GOLD], [r - 0.034, h - 0.004, LITE], [r - 0.028, h, LITE], [r - 0.012, h, LITE], [r, h - 0.012, LITE]]; rev(c, face.map(([a, z, t]) => [a, -z, t]), 28, M); { const back = rev(new Mesh(), face.map(([a, z, t]) => [a, -z, t]), 28, M); c.add(back, xform([0, 0, 0], [0, PI, 0])); }
  for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, b = (k + 1) / n * 2 * PI, q = (k + 0.5) / n * 2 * PI, P = (g, R, z) => [cos(g) * R, sin(g) * R, z], rg = r - 0.0055, z = h - 0.012, side = (g0, r0, g1, r1) => { const e = V.sub(P(g1, r1, 0), P(g0, r0, 0)), nn = V.norm([e[1], -e[0], 0]), v = [P(g0, r0, -z), P(g1, r1, -z), P(g1, r1, z), P(g0, r0, z)].map(p => c.vert(p, nn, [g0 * 2, p[2] * 4], RIM, S, M)); c.tri(v[0], v[1], v[2]); c.tri(v[0], v[2], v[3]); }; side(a, r, q, rg); side(q, rg, b, r); }
  for (const s of [1, -1]) { const g = new Mesh(), w = 0.0225, z = 0, p = []; for (let i = 0; i <= 9; i++) { const a = 2.75 - i / 9 * 3.35; p.push([-0.074 + cos(a) * 0.043, 0.043 + sin(a) * 0.043, z, w]); } p.push([-0.075, -0.035, z, w], [-0.118, -0.083, z, w]); g.tube(p, S, LITE, { seg: 6, flag: METAL }); g.tube([[-0.118, -0.083, z, w], [-0.026, -0.083, z, w]], S, LITE, { seg: 6, flag: METAL }); g.tube([[0.03, 0.083, z, w], [0.128, -0.083, z, w]], S, LITE, { seg: 6, flag: METAL }); g.tube([[0.128, 0.083, z, w], [0.03, -0.083, z, w]], S, LITE, { seg: 6, flag: METAL }); c.add(g, xform([0, 0, s * (h - 0.012)], [0, s > 0 ? 0 : PI, 0])); }
  return shade(c, 0.1, 1);
}

/* Dragon Nuke: a fat yellow bomb, nose down, with the trefoil on both flanks */
function nuke() {
  const m = new Mesh(), Y = [1, 0.76, 0.05], K = [0.09, 0.09, 0.1], WH = [0.95, 0.93, 0.88], body = z => { const u = (z + 0.05) / (z > -0.05 ? 0.33 : 0.3); return 0.215 * Math.sqrt(max(0, 1 - Math.abs(u) ** 2.5)); };       // nose at -z like a gun
  const g = new Mesh(), rows = []; for (let i = 0; i <= 5; i++) { const z = -0.35 + 0.06 * (i / 5) ** 1.4; rows.push([body(z), z, K]); } rows.push([body(-0.29), -0.29, Y]); for (let i = 1; i <= 6; i++) { const z = -0.29 + i * 0.065; rows.push([body(z), z, Y]); } rev(g, rows, 22, { flag: PAINT });
  rev(g, [[body(0.1), 0.1], [body(0.165), 0.165]], 20, { flag: PAINT, twist: 1 }, (i, k) => k % 4 < 2 ? K : Y); const tail = [[body(0.165), 0.165, Y], [0.105, 0.235, Y], [0.085, 0.3, Y], [0.085, 0.3, K], [0.08, 0.4, K], [0.07, 0.4, K], [0, 0.4, K]]; rev(g, tail, 18, { flag: PAINT });
  rev(g, [[0, -0.392], [0.022, -0.388], [0.028, -0.37], [0.045, -0.352], [0.062, -0.34]].map(r => [...r, CHROME]), 14, M);
  rev(g, [[0.205, 0.035], [0.214, 0.039], [0.214, 0.053], [0.205, 0.057]].map(r => [...r, K]), 22, { flag: PAINT });
  // fins and the drum round them
  for (let i = 0; i < 4; i++) { const a = i * Q + Q / 2; g.add(new Mesh().profile([[0.19, 0.1], [0.25, 0.09], [0.42, 0.075], [0.45, 0.075], [0.45, 0.215], [0.33, 0.215]], 0.016, S, K, { flag: PAINT, bevel: 0.004 }), xform([0, 0, 0], [0, 0, a])); }
  rev(g, [[0.218, 0.33], [0.23, 0.336], [0.23, 0.336], [0.23, 0.444], [0.23, 0.444], [0.218, 0.45], [0.206, 0.444], [0.206, 0.444], [0.206, 0.336], [0.206, 0.336], [0.218, 0.33]].map(r => [...r, Y]), 22, { flag: PAINT });
  for (const s of [0, PI]) { const cz = -0.12, at = (rho, f, up) => { const z = cz + rho * cos(f), R = body(z), a = s + rho * sin(f) / R, e = 0.004, n = V.norm([cos(a), sin(a), -(body(z + 0.004) - body(z - 0.004)) / 0.008]); return g.vert(V.add([cos(a) * R, sin(a) * R, z], V.mul(n, up)), n, [rho * 4, f], up > 0.006 ? K : WH, S, { flag: PAINT, e }); };
    const fan = (r0, r1, f0, f1, nr, nf, up) => { for (let i = 0; i < nr; i++) for (let j = 0; j < nf; j++) { const R0 = lerp(r0, r1, i / nr), R1 = lerp(r0, r1, (i + 1) / nr), F0 = lerp(f0, f1, j / nf), F1 = lerp(f0, f1, (j + 1) / nf), q = [at(R0, F0, up), at(R1, F0, up), at(R1, F1, up), at(R0, F1, up)]; if (R0 > 0) g.tri(q[0], q[3], q[2]); g.tri(q[0], q[2], q[1]); } };
    fan(0, 0.128, 0, 2 * PI, 3, 20, 0.005); fan(0.112, 0.128, 0, 2 * PI, 1, 24, 0.008); fan(0, 0.021, 0, 2 * PI, 1, 10, 0.008); for (let k = 0; k < 3; k++) fan(0.035, 0.1, k * 2.0944 + PI - 0.5236, k * 2.0944 + PI + 0.5236, 2, 4, 0.008); }
  for (const s of [-1, 1]) g.tube([[s * 0.04, 0.2, 0.02, 0.012], [s * 0.04, 0.245, 0.02, 0.012]], S, CHROME, { seg: 6, flag: METAL }); g.tube([[-0.045, 0.243, 0.02, 0.012], [0.045, 0.243, 0.02, 0.012]], S, CHROME, { seg: 6, flag: METAL });
  put(m, g, [0, 0, 0], [0, 0, 0], 0.92); return shade(m, 0.2, 1);
}

/* Death Machine: a stubby six-barrel minigun. The bore is the z axis, muzzle to -z */
function death() {
  const m = new Mesh(), DK = [0.17, 0.18, 0.21], RED = [0.82, 0.09, 0.06], SM = { flag: SPIN + METAL }, SP = { flag: SPIN + PAINT };
  for (let k = 0; k < 6; k++) { const a = k * PI / 3, x = cos(a) * 0.064, y = sin(a) * 0.064, b = rev(new Mesh(), [[0.014, -0.02, INK], [0.02, -0.022, CHROME], [0.026, -0.016, CHROME], [0.026, 0.05, CHROME], [0.0215, 0.054, CHROME], [0.0215, 0.36, CHROME]].map(r => r), 9, SM); m.add(b, xform([x, y, -0.36])); m.cyl(0.0185, 0.0185, 0.003, S, INK, [x, y, -0.378], [Q, 0, 0], 8, { flag: SPIN + MATTE }); }
  const disc = (z, w, r, c, o) => rev(m, [[0, z], [r - 0.006, z], [r, z + 0.006], [r, z + 0.006], [r, z + w - 0.006], [r, z + w - 0.006], [r - 0.006, z + w], [0, z + w]].map(q => [...q, c]), 18, o);
  disc(-0.285, 0.034, 0.1, RED, SP); disc(-0.13, 0.034, 0.1, DK, SM); m.cyl(0.026, 0.026, 0.34, S, DK, [0, 0, -0.17], [Q, 0, 0], 8, SM);
  disc(-0.02, 0.026, 0.128, [1, 0.45, 0.08], G); disc(-0.008, 0.15, 0.135, DK, M); disc(0.14, 0.03, 0.142, RED, { flag: PAINT }); disc(0.165, 0.12, 0.118, GUNMETAL, M); disc(0.28, 0.05, 0.075, DK, M);
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + 0.2; m.cyl(0.011, 0.011, 0.01, S, CHROME, [cos(a) * 0.136, sin(a) * 0.136, 0.066], [0, 0, a - Q], 6, M); }
  m.tube([[0, 0.12, 0.2, 0.018], [0, 0.215, 0.17, 0.02], [0, 0.225, 0.08, 0.026], [0, 0.225, 0.02, 0.026], [0, 0.215, -0.05, 0.02], [0, 0.12, -0.01, 0.018]], S, INK, { seg: 7, flag: MATTE }); m.box(0.05, 0.16, 0.062, S, INK, [0, -0.17, 0.225], [0.3, 0, 0], bev(0.014, T));
  // ammunition drum slung under the left, with its feed
  const d = new Mesh(); rev(d, [[0, -0.075], [0.088, -0.075], [0.1, -0.063], [0.1, -0.02], [0.1, -0.02, RED], [0.1, 0.02, RED], [0.1, 0.02], [0.1, 0.063], [0.088, 0.075], [0, 0.075]].map((r, i) => [r[0], r[1], i === 5 ? RED : [0.36, 0.42, 0.2]]), 18, { flag: PAINT }); put(m, d, [0, -0.2, 0.07]);
  const rd = rev(new Mesh(), [[0.013, 0], [0.013, 0.09], [0.008, 0.105], [0, 0.125]].map((r, i) => [...r, i > 2 ? COPPER : BRASS]), 6, M); for (let i = 0; i < 7; i++) { const a = -0.25 - i * 0.24; put(m, rd, [sin(-a) * 0.15 - 0.0, -0.09 + cos(a) * 0.0 - i * 0.012 + 0.06, 0.03], [0, 0, 0], 1.15); }
  return shade(m, 0.2, 1);
}
import * as THREE from 'three';
class Icosa extends THREE.IcosahedronGeometry {}
// One slanted projection for the wear texture: no seams, so corners are shared and the file stays small
const slim = f => () => { const m = f(); for (const v of m.v) v.uv = [Math.round((v.p[0] + v.p[2] * 0.7) * 36) / 10, Math.round((v.p[1] - v.p[2] * 0.6) * 36) / 10]; return m; };
export const POWERUPS = { pu_ammo: slim(ammo), pu_insta: slim(skull), pu_double: slim(coins), pu_nuke: slim(nuke), pu_death: slim(death) };
