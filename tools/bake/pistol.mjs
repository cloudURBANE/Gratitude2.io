// The G19 Switch: the starting pistol, built from numbers. A game prop, so only the outside is modelled.
// Units here are millimetres: +x right, +y up, -z forward, the bore is the z axis. Every face maps onto layer 14 (layers.py, `pistol`).
import * as THREE from 'three';
import { MeshoptSimplifier as MS } from 'meshoptimizer';
import { Mesh, L, LAMP, V } from './lib.mjs';
const MM = 0.001, { sin, cos, abs, min, max, hypot, PI, sqrt } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = V.mix, N = V.norm;
// bands of rows in the texture, kept two pixels clear of their neighbours
const BAND = { grip: [2, 232], poly: [238, 332], slide: [336, 428], edge: [432, 452], steel: [459, 479], brass: [487, 508] };
const row = (b, t) => -(BAND[b][0] + (BAND[b][1] - BAND[b][0]) * clamp(t)) / 512, fold = v => abs(((v % 2) + 2) % 2 - 1);
const Z0 = 60, Z1 = -114, TOP = 11, LOW = -12.5, W = 12.75, A = 22 * PI / 180, AX = [-cos(A), sin(A)];                   // slide ends, top, bottom, half width; grip axis as [y, z]

class Part extends Mesh {
  face(P, n, uv, tint = 1, o = {}) {                       // any flat fan of points; one normal or one per point; the winding follows the normal
    const each = Array.isArray(n[0]), c = V.cross(V.sub(P[1], P[0]), V.sub(P[2], P[0])), nn = each ? n[0] : n, t = typeof tint === 'number' ? [tint, tint, tint] : tint, id = P.map((p, i) => this.vert(V.mul(p, MM), N(each ? n[i] : n), uv(p, i), t, L.pistol, { flag: o.flag, ao: o.ao })); if (V.len(c) < 1e-9 && P.length < 4) return;
    const flip = V.dot(V.len(c) < 1e-9 ? V.cross(V.sub(P[2], P[0]), V.sub(P[3], P[0])) : c, nn) < 0; for (let i = 1; i < P.length - 1; i++) flip ? this.tri(id[0], id[i + 1], id[i]) : this.tri(id[0], id[i], id[i + 1]);
  }
  // box with softened edges: flat faces keep flat normals and the narrow bevels blend between them, so edges catch the light
  block([w, h, d], [x, y, z], band = 'slide', o = {}) {
    const b = o.b ?? 0.5, H = [w / 2, h / 2, d / 2], m = o.m, tint = o.tint ?? 1, put = p => { let q = p; if (o.shape) q = o.shape(q); if (o.rot) { const e = new THREE.Vector3(...q).applyEuler(new THREE.Euler(...o.rot, 'YXZ')); q = e.toArray(); } return V.add(q, [x, y, z]); }, dir = n => o.rot ? new THREE.Vector3(...n).applyEuler(new THREE.Euler(...o.rot, 'YXZ')).toArray() : n;
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const u = (a + 1) % 3, v = (a + 2) % 3, at = (i, j) => { const p = [0, 0, 0]; p[a] = s * H[a]; p[u] = i * (H[u] - b); p[v] = j * (H[v] - b); return p; }, n = [0, 0, 0]; n[a] = s; const P = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)]; this.face(P.map(put), dir(n), (_, i) => [((P[i][2] * 1.3 + P[i][0]) / 100) + (o.u || 0), row(band, 0.5 + 0.7 * (a === 1 ? P[i][0] : P[i][1]) / max(12, h, w))], tint, o); }
    for (let a = 0; a < 3; a++) { const u = (a + 1) % 3, v = (a + 2) % 3; for (const s of [-1, 1]) for (const t of [-1, 1]) { const n1 = [0, 0, 0], n2 = [0, 0, 0]; n1[u] = s; n2[v] = t; const p = (e, k) => { const q = [0, 0, 0]; q[a] = e * (H[a] - b); q[u] = s * (H[u] - (k ? b : 0)); q[v] = t * (H[v] - (k ? 0 : b)); return q; }; this.face([p(-1, 0), p(1, 0), p(1, 1), p(-1, 1)].map(put), [n1, n1, n2, n2].map(dir), (_, i) => [((i === 1 || i === 2 ? 1 : -1) * H[a]) / 120 + (o.u || 0) + s * 0.13, row(o.edge || (band === 'slide' ? 'edge' : band), i < 2 ? 0 : 1)], tint, o); } } void m;
  }
  // turned part about the z axis: [radius, z] from front to back; hard keeps every ring crisp
  turn(pts, [x, y], band, { seg = 20, tint = 1, hard = 0.75, u = 1, a0 = 0, a1 = 2 * PI, flag, ao = 1 } = {}) {
    const nr = pts.slice(1).map((p, i) => { const q = pts[i], dz = p[1] - q[1], dr = p[0] - q[0], l = hypot(dz, dr) || 1; return [dz / l, -dr / l]; }), t = k => typeof tint === 'function' ? tint(pts[k]) : tint;
    for (let k = 0; k < pts.length - 1; k++) { const nA = k && nr[k - 1][0] * nr[k][0] + nr[k - 1][1] * nr[k][1] > hard ? [(nr[k][0] + nr[k - 1][0]) / 2, (nr[k][1] + nr[k - 1][1]) / 2] : nr[k], nB = k < nr.length - 1 && nr[k + 1][0] * nr[k][0] + nr[k + 1][1] * nr[k][1] > hard ? [(nr[k][0] + nr[k + 1][0]) / 2, (nr[k][1] + nr[k + 1][1]) / 2] : nr[k];
      for (let i = 0; i < seg; i++) { const g = j => a0 + (a1 - a0) * j / seg, P = [[k, i], [k, i + 1], [k + 1, i + 1], [k + 1, i]].map(([q, j]) => [x + pts[q][0] * cos(g(j)), y + pts[q][0] * sin(g(j)), pts[q][1]]), Q = [[nA, i], [nA, i + 1], [nB, i + 1], [nB, i]].map(([q, j]) => [q[0] * cos(g(j)), q[0] * sin(g(j)), q[1]]); this.face(P, Q, (p, c) => [(pts[c < 2 ? k : k + 1][1] + pts[c < 2 ? k : k + 1][0]) / 90 * u, row(band, fold((c === 1 || c === 2 ? i + 1 : i) / seg * 2))], t(k), { flag, ao }); } }
  }
}

/* ---------- slide ---------- */
const sideUV = p => [(Z0 - p[2]) / 174, row('slide', (7.2 - p[1]) / 19.3)], topUV = p => [(Z0 - p[2]) / 174 + 0.31, row('slide', 0.5 + p[0] / 18)], endUV = p => [p[0] / 120 + 0.4, row('slide', 0.06 + (TOP - p[1]) / 27)], edgeUV = (p, i) => [(p[2] + p[1] * 2) / 120, row('edge', i === 0 || i === 1 ? 0.05 : 0.95)];
const PORT = [-3, -37], PX = -6.6, PY = 1.2;
// right half of the cross-section from the bottom edge up to the flat top. d: how deep a serration bites, e: how far the ends are rounded off
const outline = (d = 0, e = 0) => { const w = W - d - e, t = TOP - e * 0.8; return [[w - 0.45, LOW], [w, LOW + 0.45], [w, 7.1 - (d ? 0 : 0) - e * 0.5], [w - 0.35, 7.65 - e * 0.5 + 0 * d], [9.35 - e * 0.4, t - 0.4], [8.85 - e * 0.4, t], [0, t]]; };
function slide() {
  const m = new Part(), st = [[Z0, 0, 0.9], [Z0 - 0.9, 0, 0], [Z0 - 6, 0, 0]];
  for (let i = 0; i < 9; i++) { const z = Z0 - 7 - i * 3.5; st.push([z, 0, 0], [z - 0.45, 0.85, 0], [z - 1.55, 0.85, 0], [z - 2.0, 0, 0]); }
  st.push([PORT[0], 0, 0], [PORT[1], 0, 0]); for (let i = 0; i < 6; i++) { const z = Z1 + 31.5 - i * 3.5; st.push([z, 0, 0], [z - 0.45, 0.85, 0], [z - 1.55, 0.85, 0], [z - 2.0, 0, 0]); } st.push( [Z1 + 2.6, 0, 0], [Z1 + 0.8, 0, 0.9], [Z1, 0, 2.2]);
  const S3 = 1 / sqrt(2), n0 = { side: [1, 0, 0], ch: [S3, S3, 0], up: [0, 1, 0], low: [0, -1, 0] }, rows = [['low', 'side', 'edge'], ['side', 'side', 'side'], ['side', 'ch', 'edge'], ['ch', 'ch', 'ch'], ['ch', 'up', 'edge'], ['up', 'up', 'top']];
  for (const s of [1, -1]) for (let k = 0; k < rows.length; k++) for (let i = 0; i < st.length - 1; i++) {
    let j = i + 1; if (k > 3) { while (j < st.length - 1 && st[i][2] === 0 && st[j][2] === 0 && st[j][0] > PORT[0]) j++; }                              // the top has no serrations, so it needs no cuts there
    const [za, da, ea] = st[i], [zb, db, eb] = st[j], port = za <= PORT[0] && zb >= PORT[1], a = outline(da, ea), b = outline(db, eb), [na, nb, kind] = rows[k]; if (k > 3 && i && st[i][2] === 0 && st[i - 1][2] === 0 && st[i][0] >= PORT[0] + 0.01) continue;
    let pa = [a[k], a[k + 1]], pb = [b[k], b[k + 1]]; if (port && s > 0) { if (k > 1) continue; if (k === 1) { pa = [pa[0], [W, PY]]; pb = [pb[0], [W, PY]]; } } if (port && s < 0 && k === 5) { pa = [pa[0], [-PX, TOP]]; pb = [pb[0], [-PX, TOP]]; }
    const X = (q, z) => [q[0] * s, q[1], z], P = [X(pa[0], za), X(pb[0], zb), X(pb[1], zb), X(pa[1], za)], tilt = (n, e, z) => { const q = n0[n], f = e > 0 ? (z > 0 ? 1 : -1) * (e > 1.5 ? 1.6 : 0.8) : 0; return N([q[0] * s, q[1], f]); };
    let n = [tilt(na, ea, za), tilt(na, eb, zb), tilt(nb, eb, zb), tilt(nb, ea, za)], tint = 1; const cut = da !== db; if (kind === 'side' || kind === 'ch') { if (cut) { const c = V.cross(V.sub(P[1], P[0]), V.sub(P[2], P[0])), f = N(V.mul(c, c[0] * s < 0 ? -1 : 1)); n = f; tint = 1; } else if (da > 0) tint = 0.62; } else if (da > 0 && db > 0) tint = 0.6;
    const uv = kind === 'side' ? sideUV : kind === 'ch' ? p => [(Z0 - p[2]) / 174 + 0.13, row('slide', 0.04 + (abs(p[0]) - 9.3) / 3.4 * 0.9)] : kind === 'top' ? topUV : edgeUV, near = ea > 0 || eb > 0; m.face(P, n, cut && kind === 'side' ? p => [(p[2] + p[0]) / 60, row('edge', fold(p[1] / 9))] : near && kind !== 'edge' ? (p, q) => [(p[1] + p[0]) / 90, row('edge', q === 0 || q === 3 ? 0.1 : 0.9)] : uv, cut && kind === 'side' ? 0.8 : tint);
  }
  // ends. The front has the barrel and guide rod openings in it.
  const cap = (z, e, holes, n) => { const o = outline(0, e), pts = [...o.slice(0, 6), ...o.slice(0, 6).reverse().map(([x, y]) => [-x, y])], sh = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); for (const [y, r, c = 24] of holes) { const h = new THREE.Path(); for (let i = 0; i < c; i++) h.lineTo(cos(-i / c * 2 * PI) * r, y + sin(-i / c * 2 * PI) * r); sh.holes.push(h); } const g = new THREE.ShapeGeometry(sh), q = g.attributes.position, I = g.index; for (let i = 0; i < I.count; i += 3) m.face([0, 1, 2].map(k => [q.getX(I.getX(i + k)), q.getY(I.getX(i + k)), z]), n, endUV); };
  cap(Z0, 0.9, [], [0, 0, 1]); cap(Z1, 2.2, [[0, 7.1], [-9.7, 2.9, 14]], [0, 0, -1]);
  for (const [y, r] of [[0, 7.1], [-9.7, 2.9]]) { m.turn([[r, Z1 + 14], [r, Z1 + 0.4]], [0, y], 'slide', { seg: r > 4 ? 24 : 14, tint: 0.35 }); m.turn([[r, Z1 + 0.4], [r + 0.05, Z1 - 0.02]], [0, y], 'edge', { seg: r > 4 ? 24 : 14 }); } for (const f of m.v.slice(-1)) void f;
  // ejection port: breech face, front wall, floor and thin bright lips
  const [z0, z1] = PORT, dark = 0.3, wall = (z, n) => m.face([[PX, 0.4, z], [W, 0.4, z], [W, 7.1, z], [9.35, TOP - 0.4, z], [PX, TOP, z]], n, endUV, dark * 1.5); wall(z0, [0, 0, -1]); wall(z1, [0, 0, 1]); m.face([[PX, TOP, z0], [PX, TOP, z1], [PX, -2, z1], [PX, -2, z0]], [1, 0, 0], sideUV, dark); m.face([[W, PY, z0], [W, PY, z1], [7, PY - 0.6, z1], [7, PY - 0.6, z0]], [0.1, 1, 0], sideUV, dark * 1.6); m.face([[PX, -2, z0], [W - 1, -2, z0], [W - 1, -2, z1], [PX, -2, z1]], [0, 1, 0], sideUV, 0.12);
  const lip = (a, b, n1, n2, q) => m.face([a, b, V.add(b, q), V.add(a, q)], [n1, n1, n2, n2], (p, i) => [(p[2] + p[1]) / 70, row('edge', i < 2 ? 0.2 : 0.8)]); lip([W + 0.02, PY - 0.45, z0], [W + 0.02, PY - 0.45, z1], [1, 0, 0], [0, 1, 0], [-0.45, 0.47, 0]); lip([W + 0.02, PY, z0 + 0.4], [W + 0.02, 7.1, z0 + 0.4], [1, 0, 0], [0, 0, -1], [-0.3, 0, -0.42]); lip([PX - 0.4, TOP + 0.02, z0], [PX - 0.4, TOP + 0.02, z1], [0, 1, 0], [1, 0, 0], [0.42, -0.4, 0]); lip([PX, TOP + 0.02, z0 + 0.4], [8.85, TOP + 0.02, z0 + 0.4], [0, 1, 0], [0, 0, -1], [0, -0.3, -0.42]); lip([PX, TOP + 0.02, z1 - 0.4], [8.85, TOP + 0.02, z1 - 0.4], [0, 1, 0], [0, 0, 1], [0, -0.3, 0.42]); lip([W + 0.02, PY, z1 - 0.4], [W + 0.02, 7.1, z1 - 0.4], [1, 0, 0], [0, 0, 1], [-0.3, 0, 0.42]);
  m.block([0.7, 2.5, 15.5], [W + 0.05, 3.6, 5.2], 'slide', { b: 0.25, tint: 0.95 }); m.face([[W + 0.03, 1.9, 13.6], [W + 0.03, 5.3, 13.6], [W + 0.03, 5.3, -2.9], [W + 0.03, 1.9, -2.9]], [1, 0, 0], sideUV, 0.2);
  sights(m); selector(m); return m;
}
function sights(m) {
  // rear: a U-notch block on a dovetail; front: a post. The three dots sit on one line, 15 mm over the bore.
  const y0 = TOP, h = 5.9, z = 47, tilt = q => [q[0] * (1 - 0.10 * (q[1] > 0 ? 1 : 0)), q[1], q[2] - (q[1] > 0 ? 0.9 * (q[2] < 0 ? -1 : 0) : 0)]; m.block([21.5, 1.6, 8.6], [0, y0 + 0.5, z], 'slide', { b: 0.4, tint: 0.85 });
  for (const s of [-1, 1]) { m.block([8.1, h - 1, 7.2], [s * 6.05, y0 + 1 + (h - 1) / 2, z], 'slide', { b: 0.45, tint: 0.8, shape: q => [q[0] + (q[1] > 0 && q[0] * s > 0 ? -s * 1.1 : 0), q[1], q[2] + (q[1] > 0 && q[2] < 0 ? 1.6 : 0)], u: 0.2 + s * 0.1 }); } m.block([5, 1.6, 7], [0, y0 + 1.7, z], 'slide', { b: 0.3, tint: 0.6 });
  const dot = (x, zz, r, c, ring = [0.08, 0.08, 0.08]) => { const f = (R, q, t, fl) => { const n = 14; m.face(Array.from({ length: n }, (_, i) => [x + cos(i / n * 2 * PI) * R, SIGHT + sin(i / n * 2 * PI) * R, zz + q]), [0, 0, 1], () => [0.1, row('poly', 0.5)], t, { flag: fl }); }; f(r * 1.45, 0.06, ring); f(r, 0.12, c, LAMP); };
  dot(-4.9, z + 3.6, 0.95, [0.5, 1.02, 0.52]); dot(4.9, z + 3.6, 0.95, [0.5, 1.02, 0.52]); m.block([3.7, 5.6, 6.6], [0, y0 + 2.6, -105], 'slide', { b: 0.35, tint: 0.75, shape: q => [q[0], q[1], q[2] + (q[1] > 0 && q[2] < 0 ? 2.4 : 0)] }); dot(0, -101.7, 1.15, [0.62, 1.2, 0.6], [1.5, 1.5, 1.5]);
}
const SIGHT = 15;
// the selector on the slide's back plate: a small machined housing with a cross lever and painted marks
function selector(m) {
  m.block([19.5, 19.6, 1.2], [0, -1.6, Z0 + 0.35], 'poly', { b: 0.4, tint: 0.8, edge: 'poly' }); m.block([15.6, 14.6, 8.4], [0, -0.9, Z0 + 4.6], 'slide', { b: 0.9, tint: [1.5, 1.52, 1.58], u: 0.37 });
  for (const y of [-6.6, 4.8]) m.block([15.75, 0.7, 7], [0, y, Z0 + 4.6], 'slide', { b: 0.15, tint: 0.4 }); m.turn([[0, Z0 + 11.6], [3.4, Z0 + 11.6], [4.1, Z0 + 11.0], [4.1, Z0 + 8.6]].reverse().map(([r, z]) => [r, z]).reverse(), [0, -0.9], 'steel', { seg: 18, tint: 0.75, u: 3 }); m.block([2.3, 7.4, 1.5], [0, -0.9, Z0 + 12], 'steel', { b: 0.35, tint: 1, edge: 'steel', rot: [0, 0, -0.62] });
  const mark = (x, y, r, c) => m.face(Array.from({ length: 10 }, (_, i) => [x + cos(i * 0.6283) * r, y + sin(i * 0.6283) * r, Z0 + 8.87]), [0, 0, 1], () => [0, row('poly', 0.5)], c); mark(-5.6, 2.6, 0.62, [1.9, 1.9, 1.85]); for (let i = 0; i < 3; i++) mark(5.7, 1.5 + i * 1.65, 0.62, [2, 0.35, 0.25]);
  for (const s of [-1, 1]) m.turn([[1.0, Z0 + 8.95], [1.0, Z0 + 8.7]].reverse(), [s * 5.4, -5.6], 'steel', { seg: 8, tint: 0.5 });
}

/* ---------- barrel ---------- */
function barrel(m) {
  const T = -113.2, E = T - 17, pts = [[4.45, E + 1.1], [4.75, E + 0.35], [5.5, E], [6.05, E + 0.15], [6.25, E + 0.7]], pitch = 1.05; for (let i = 0; i < 12; i++) { const z = E + 0.95 + i * pitch; pts.push([6.55, z + 0.3], [5.9, z + 0.8]); }
  const Zs = E + 0.95 + 12 * pitch; pts.push([5.9, Zs + 0.2], [5.9, Zs + 1.0], [6.75, Zs + 1.35], [6.8, Zs + 1.6], [6.8, Z1 + 16]); m.turn(pts, [0, 0], 'steel', { seg: 20, hard: 0.8, tint: p => p[0] < 6.1 && p[1] > E + 1 && p[0] > 5.5 ? 0.45 : 1 });
  m.turn([[4.4, E + 26], [4.45, E + 1.1]], [0, 0], 'steel', { seg: 22, tint: 0.16 }); m.face(Array.from({ length: 12 }, (_, i) => [cos(i / 12 * 2 * PI) * 4.5, sin(i / 12 * 2 * PI) * 4.5, E + 14]), [0, 0, -1], () => [0, row('steel', 0.5)], 0.02);
  // chamber hood, sitting in the port
  const z0 = PORT[0] - 0.5, z1 = PORT[1] + 0.7, P = [[PX + 0.6, 2], [PX + 0.6, TOP - 0.75], [PX + 0.95, TOP - 0.45], [8.4, TOP - 0.45], [8.95, TOP - 0.7], [11.7, 7.4], [12.05, 6.8], [12.05, 0.4]], nn = [[-1, 0], [0, 1], [0, 1], [0.7, 0.7], [0.7, 0.7], [1, 0], [1, 0]], bev = [0, 1, 0, 1, 0, 1, 0];
  for (let i = 0; i < 7; i++) { const a = P[i], b = P[i + 1], n = bev[i] ? null : [...nn[i], 0], nA = bev[i] ? [...(nn[i - 1]), 0] : n, nB = bev[i] ? [...nn[i + 1], 0] : n; m.face([[...a, z0], [...a, z1], [...b, z1], [...b, z0]], [nA, nA, nB, nB], p => [p[2] / 50, row('steel', fold((p[0] + p[1]) / 24))], 0.95); m.face([[...a, z1], [...b, z1], [0, 0, z1]], [0, 0, -1], p => [p[0] / 60, row('steel', 0.5)], 0.6); }
  for (const z of [z0, z1]) m.face(P.map(p => [...p, z]), [0, 0, z === z0 ? 1 : -1], p => [p[0] / 60, row('steel', fold(p[1] / 20))], 0.5);
  m.turn([[6.8, z1 - 60], [6.8, z1 + 1]], [0, 0], 'steel', { seg: 18, tint: 0.7 }); m.turn([[2.5, Z1 + 0.4], [2.5, Z1 + 20]], [0, -9.7], 'steel', { seg: 12, tint: 0.7 }); m.turn([[0, Z1 + 0.35], [2.1, Z1 + 0.35], [2.5, Z1 + 0.7]], [0, -9.7], 'steel', { seg: 12, tint: 0.55 });
}

/* ---------- frame: moulded in one piece, so it is carved from a distance field with soft radii and then thinned out ---------- */
const poly = pts => (z, y) => { let d = 1e9, s = 1; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j], ex = bx - ax, ey = by - ay, wx = z - ax, wy = y - ay, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey)), dx = wx - ex * t, dy = wy - ey * t; d = min(d, dx * dx + dy * dy); if ((y >= ay) !== (y >= by)) { const c = ex * wy - ey * wx; if ((ay > by) ? c > 0 : c < 0) s = -s; } } return s * sqrt(d); };
const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return b * (1 - h) + a * h - k * h * (1 - h); }, smax = (a, b, k) => -smin(-a, -b, k), slab = (d2, x, h, r) => { const a = d2 + r, b = abs(x) - h + r; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - r; };
const spline = (P, n = 6) => { const out = [], m = P.length; for (let i = 0; i < m; i++) { const p = [-1, 0, 1, 2].map(k => P[(i + k + m) % m]); if (P[i][2]) { out.push(P[i]); if (P[(i + 1) % m][2]) continue; } for (let k = P[i][2] ? 1 : 0; k < n; k++) { const t = k / n; out.push([0, 1].map(q => 0.5 * (2 * p[1][q] + (p[2][q] - p[0][q]) * t + (2 * p[0][q] - 5 * p[1][q] + 4 * p[2][q] - p[3][q]) * t * t + (3 * p[1][q] - p[0][q] - 3 * p[2][q] + p[3][q]) * t * t * t))); } } return out; };
const body = poly([[-109, -12.7], [56, -12.7], [57, -18], [44, -30], [2, -31], [-44, -28], [-56, -25.2], [-108.4, -24.2]]);                               // [z, y], third value: corner
const gripP = poly(spline([[-6, -27, 1], [53, -17, 1], [63.5, -17.2, 1], [65.5, -19.5], [62, -23], [54.5, -29], [52.2, -37], [56, -50], [63, -66], [69.5, -82], [76.5, -100], [79.4, -108, 1], [30.5, -112.5, 1], [25.8, -100], [20.6, -86], [15.6, -72], [10.4, -58], [4.6, -46], [-1.2, -38]], 5));
const guardO = poly([[2, -24], [-55.5, -24], [-57.2, -46], [-56, -52.5], [-50, -55.6], [-20, -55.4], [-4, -52], [4, -46], [8, -38]]), guardI = poly(spline([[-4, -28], [-14, -26.2], [-40, -26.2], [-49.4, -28.4], [-51.4, -36], [-50.6, -47.6], [-46.4, -50.9], [-24, -50.9], [-12, -49.4], [-5.2, -44], [-3.2, -36]], 4)), well = [18, 11.2];
const alongG = (y, z) => (y + 27) * AX[0] + (z - 24) * AX[1], acrossG = (y, z) => (z - 24) * -AX[0] + (y + 27) * AX[1];
function frameD(x, y, z) {
  const ax = abs(x); let d = slab(body(z, y), x, 12.6, 1.0); const g = gripP(z, y); d = smin(d, slab(g, x, 14.9 - 1.2 * clamp((-y - 25) / 30) + 1.6 * clamp((-y - 60) / 50) - 0.9 * Math.exp(-(((y + 40) / 9) ** 2)), 8.5), 3.2);
  const o = guardO(z, y), i = guardI(z, y), wide = 5.6 + 1.6 * clamp((z + 18) / 20), rim = slab(max(o, -i), x, wide, 1.7); d = smin(d, rim, 2.2); d = smax(d, -slab(i, x, 40, 0.1), 0.8);
  // relief: accessory rail with one cross slot, thumb scallops, seams, magazine well, flare at the bottom
  if (z < -57 && z > -112) { d = smax(d, -(max(abs(y + 19.3) - 1.35, 10.6 - ax, z + 59)), 0.3); d = smax(d, -max(abs(z + 73) - 2.7, y + 21.2), 0.35); d = smax(d, -max(abs(z + 96) - 0.5, 11.9 - ax, y + 24), 0.3); }
  const q = hypot((z - 2) / 17, (y + 27.5) / 7.5, (ax - 20.4) / 7.2); d = smax(d, -(q - 1) * 6.5, 1.4);
  const t = acrossG(y, z);
  if (y < -88) d = max(d, -max(ax - well[1], abs(t - 2.8) - well[0]));
  return max(d, y + 12.7);
}
function carve(f, lo, hi, cell, tris, paint) {              // surface nets, then drop triangles nobody misses
  const [nx, ny, nz] = lo.map((l, i) => Math.ceil((hi[i] - l) / cell) + 1), D = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k), B = 4;
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) { const c = f(lo[0] + (I + 2) * cell, lo[1] + (J + 2) * cell, lo[2] + (K + 2) * cell), far = abs(c) > cell * 8; for (let k = K; k < min(nz, K + B); k++) for (let j = J; j < min(ny, J + B); j++) for (let i = I; i < min(nx, I + B); i++) D[at(i, j, k)] = far ? c : f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell); }
  const id = new Int32Array(D.length).fill(-1), P = [], ix = []; for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let mask = 0, s = [0, 0, 0], n = 0; const c = []; for (let q = 0; q < 8; q++) { const d = D[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; c.push(d); if (d < 0) mask |= 1 << q; } if (!mask || mask === 255) continue; for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); for (let q = 0; q < 3; q++) { const A = a >> q & 1; s[q] += A + ((b >> q & 1) - A) * t; } n++; } id[at(i, j, k)] = P.length; P.push([lo[0] + (i + s[0] / n) * cell, lo[1] + (j + s[1] / n) * cell, lo[2] + (k + s[2] / n) * cell]); }
  const st = [1, nx, nx * ny]; for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const c = at(i, j, k), a = D[c] < 0; for (let q = 0; q < 3; q++) { if (a === D[c + st[q]] < 0) continue; const u = st[(q + 1) % 3], v = st[(q + 2) % 3], [A, X, Y, Z] = [id[c], id[c - u], id[c - u - v], id[c - v]]; if (min(A, X, Y, Z) < 0) continue; a ? ix.push(A, X, Y, A, Y, Z) : ix.push(A, Y, X, A, Z, Y); } }
  const h = cell * 0.4, grad = p => N([0, 1, 2].map(i => { const a = [...p], b = [...p]; a[i] += h; b[i] -= h; return f(...a) - f(...b); })); for (let r = 0; r < 2; r++) for (let i = 0; i < P.length; i++) P[i] = V.sub(P[i], V.mul(grad(P[i]), clamp(f(...P[i]), -cell / 2, cell / 2)));
  const G = P.map(grad), [out, err] = MS.simplifyWithAttributes(new Uint32Array(ix), new Float32Array(P.flat()), 3, new Float32Array(G.flat()), 3, [1.1, 1.1, 1.1], null, tris * 3, 1, []); const m = new Part(), seen = new Map();
  const ao = p => { let a = 0; const n = grad(p); for (let i = 1; i <= 4; i++) { const r = i * 1.6; a += max(0, r - f(...V.add(p, V.mul(n, r)))) / r / i; } return clamp(1 - a * 0.45, 0.25, 1); }, AO = new Map();
  for (let i = 0; i < out.length; i += 3) { const t = [out[i], out[i + 1], out[i + 2]], fn = N(V.cross(V.sub(P[t[1]], P[t[0]]), V.sub(P[t[2]], P[t[0]]))), { key, uv, tint } = paint(fn, V.mul(V.add(V.add(P[t[0]], P[t[1]]), P[t[2]]), 1 / 3)); m.tri(...t.map(v => { const k = v + key; if (!seen.has(k)) { if (!AO.has(v)) AO.set(v, ao(P[v])); seen.set(k, m.vert(V.mul(P[v], MM), G[v], uv(P[v]), tint, L.pistol, { ao: AO.get(v) })); } return seen.get(k); })); }
  void err; return m;
}
const S5 = 110;                                             // millimetres the texture spans
function frame(tris) {
  return carve(frameD, [-19, -117, -112], [19, -10, 70], 0.85, tris, (n, c) => {
    const a = n.map(abs), grip = gripP(c[2], c[1]) < 1.5 && c[1] < -31 && c[1] > -110 && a[1] < 0.75;
    if (grip) return a[0] > 0.55 ? { key: 'g', tint: [1, 1, 1], uv: p => [(alongG(p[1], p[2]) + 6) / S5, row('grip', 0.5 + (acrossG(p[1], p[2]) - 2.5) / 50)] } : { key: 's' + (n[2] > 0), tint: [1, 1, 1], uv: p => [(alongG(p[1], p[2]) + 6) / S5, row('grip', 0.5 + p[0] / 50)] };
    return a[0] >= a[1] && a[0] >= a[2] ? { key: 'x', tint: [1, 1, 1], uv: p => [p[2] / S5, row('poly', fold((p[1] + 12) / 20))] } : a[1] > a[2] ? { key: 'y', tint: [1, 1, 1], uv: p => [p[2] / S5 + 0.4, row('poly', fold((p[0] + 13) / 20))] } : { key: 'z', tint: [1, 1, 1], uv: p => [p[1] / S5 + 0.2, row('poly', fold((p[0] + 13) / 20))] };
  });
}
function trim(m) {                                          // trigger, levers, buttons, pins
  const side = [[-23, -27], [-24.2, -32], [-27.4, -38], [-30.6, -43.4], [-31, -45.6], [-29.4, -46.4], [-27, -44.4], [-22.6, -38], [-19.4, -32], [-18.4, -27]], tri = (w, x, off, tint, b) => { const h = w / 2, P = side.map(([z, y]) => [z - off, y]), nn = P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length], t = [c[0] - a[0], c[1] - a[1]], l = hypot(...t); return [t[1] / l, -t[0] / l]; }), uv = p => [p[1] / 60, row('poly', 0.5 + p[0] / 30)]; const sg = (() => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length]; s += a[0] * c[1] - c[0] * a[1]; } return s > 0 ? 1 : -1; })();
    for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, n = k => [0, nn[k][1] * sg, nn[k][0] * sg], q = (k, s, e) => [x + s * (h - (e ? 0 : b)), P[k][1] - (e ? nn[k][1] * sg * b : 0), P[k][0] - (e ? nn[k][0] * sg * b : 0)]; m.face([q(i, -1), q(j, -1), q(j, 1), q(i, 1)], [n(i), n(j), n(j), n(i)], uv, tint); for (const s of [-1, 1]) m.face([q(i, s), q(j, s), q(j, s, 1), q(i, s, 1)], [n(i), n(j), [s, 0, 0], [s, 0, 0]], uv, tint); }
    const T = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(...p)), []); for (const s of [-1, 1]) for (const t of T) m.face(t.map(k => [x + s * h, P[k][1] - nn[k][1] * sg * b, P[k][0] - nn[k][0] * sg * b]), [s, 0, 0], uv, tint); };
  tri(8, 0, 0, 0.85, 0.7); tri(2.4, 0, 1.3, 1.15, 0.3);
  m.block([1.5, 2.6, 21], [-13.2, -15.2, 5], 'slide', { b: 0.35, tint: 0.9 }); m.block([2.4, 4.4, 5.6], [-13.7, -15.6, -4.2], 'slide', { b: 0.6, tint: 0.95 }); for (let i = 0; i < 3; i++) m.block([0.5, 3.4, 0.7], [-15, -15.6, -5.6 + i * 1.5], 'slide', { b: 0.12, tint: 0.5 });                 // slide stop
  for (const s of [-1, 1]) m.block([1.6, 3.6, 6.4], [s * 13.0, -15.7, -30], 'slide', { b: 0.4, tint: 0.85 });                                                               // takedown lever
  m.block([3.2, 8.2, 6.6], [-13.7, -33.5, -1.2], 'poly', { b: 0.9, tint: 0.9 }); for (let i = 0; i < 4; i++) m.block([0.5, 0.7, 5.2], [-15.3, -36.2 + i * 1.8, -1.2], 'poly', { b: 0.12, tint: 0.55 });                                                // magazine release
  for (const [y, z, r] of [[-17.5, -14, 1.5], [-22.5, -17, 1.2], [-21, 40, 1.3]]) for (const s of [-1, 1]) { const n = 10; m.face(Array.from({ length: n }, (_, i) => [s * 12.72, y + cos(i / n * 2 * PI) * r, z + sin(i / n * 2 * PI) * r]), [s, 0, 0], p => [p[1] / 80, row('slide', 0.5)], 1.5); m.face(Array.from({ length: n }, (_, i) => [s * 12.68, y + cos(i / n * 2 * PI) * r * 1.3, z + sin(i / n * 2 * PI) * r * 1.3]), [s, 0, 0], p => [p[1] / 80, row('poly', 0.5)], 0.3); }
  m.block([22, 1, 150], [0, -12.9, -26], 'slide', { b: 0.1, tint: 0.12 });                                                                                                 // darkness between slide and frame
}

/* ---------- magazine: 33 rounds, so it hangs well below the grip ---------- */
function magazine() {
  const m = new Part(), at = (s, t, x) => { const y = -27 + s * AX[0] + t * AX[1], z = 24 + s * AX[1] - t * AX[0]; return [x, y, z]; }, dn = (s, t) => [0, s * AX[0] + t * AX[1], s * AX[1] - t * AX[0]], c = 2.8;
  const ring = (g, hw = 10.9, hd = 17.4, r = 3.4) => { const o = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (const k of [0, 0.5, 1]) { const a = (a0 + k) * PI / 2, R = r * (sz > 0 ? 1 : 1.5); o.push([sx * (hw + g - R) + cos(a) * R, sz * (hd + g - R) + sin(a) * R, cos(a), sin(a)]); } return o; };
  const lay = [[3, -0.6], [3.6, 0], [86, 0], [142, 0], [142, 0.9], [144, 0.9], [144, 0], [149.4, 0], [149.4, 0.9], [151.4, 0.9], [151.4, 0], [156.6, 0], [156.6, 1.2], [157.2, 1.8], [167.4, 2.3], [168.4, 1.3]];
  for (let i = 0; i < lay.length - 1; i++) { const [sa, ga] = lay[i], [sb, gb] = lay[i + 1], A1 = ring(ga), B1 = ring(gb), step = sa === sb; for (let k = 0; k < 12; k++) { const j = (k + 1) % 12, nn = q => step ? dn(gb > ga ? -1 : 1, 0) : [0, 0, 0].map((_, w) => dn(0, q[3])[w] + (w ? 0 : q[2])), P = [[A1[k], sa], [A1[j], sa], [B1[j], sb], [B1[k], sb]]; m.face(P.map(([q, s]) => at(s, c + q[1], q[0])), step ? nn() : P.map(([q]) => nn(q)), (_, w) => [P[w][1] / S5 + 0.05, row('poly', fold((k < 6 ? 0 : 0.3) + (P[w][0][1] + 20) / 24 + P[w][0][0] / 40))], step ? 0.6 : ga > 1 ? 0.95 : 0.85); } }
  const end = (g, s, d, t) => m.face(ring(g).map(q => at(s, c + q[1], q[0])), dn(d, 0), p => [p[0] / S5, row('poly', fold(p[2] / 20))], t); end(1.3, 168.4, 1, 0.8); end(-0.6, 3, -1, 0.3);
  for (let i = 0; i < 6; i++) { const s = 92 + i * 9; m.face(Array.from({ length: 10 }, (_, k) => at(s + sin(k * 0.6283) * 1.7, c + 17.48, cos(k * 0.6283) * 1.7)), dn(0, 1), p => [p[0] / 60, row('brass', 0.5)], 0.9); m.face(Array.from({ length: 10 }, (_, k) => at(s + sin(k * 0.6283) * 2.2, c + 17.44, cos(k * 0.6283) * 2.2)), dn(0, 1), p => [p[0] / 60, row('poly', 0.5)], 0.25); }      // witness holes
  const r = new Part(); shell(r, true); const M = new THREE.Matrix4().compose(new THREE.Vector3(...V.mul(at(-0.2, 2.4, 0), MM)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-A * 0.75, 0, 0)), new THREE.Vector3(1, 1, 1)); m.add(r, M); return m;
}
// a spent case, nose toward -z; with a bullet it is the round on top of the magazine
export function shell(m = new Part(), live, seg = 12) { m.turn([[4.45, -9.5], [4.9, -9.4], [4.95, 7.4], [4.2, 7.9], [4.2, 8.6], [4.95, 9.0], [4.95, 9.6]], [0, 0], 'brass', { seg, u: 2 }); m.turn([[4.95, 9.6], [2.4, 9.62]], [0, 0], 'brass', { seg, tint: 0.9, u: 2 }); m.turn([[2.4, 9.62], [0, 9.5]], [0, 0], 'brass', { seg, tint: [1.1, 1.1, 1.4], u: 2 }); live ? m.turn([[0, -19.4], [2, -18.8], [3.6, -16.4], [4.45, -12.6], [4.45, -9.5]], [0, 0], 'brass', { seg, tint: [0.95, 0.75, 0.7], hard: 0.3, u: 2 }) : m.turn([[4.4, 5], [4.45, -9.5]], [0, 0], 'brass', { seg, tint: 0.3, u: 2 }); if (!live) m.face(Array.from({ length: seg }, (_, i) => [cos(i / seg * 2 * PI) * 4.4, sin(i / seg * 2 * PI) * 4.4, 5]), [0, 0, -1], () => [0, row('brass', 0.5)], 0.15); return m; }

// The one in other players' hands: a single mesh with the same outline and texture, a tenth of the triangles.
function far() {
  const g = frame(420), mid = (Z0 + Z1) / 2; g.block([W * 2, TOP - LOW, Z0 - Z1], [0, (TOP + LOW) / 2, mid], 'slide', { b: 2.6 }); g.block([8, 0.6, 34], [6.4, TOP, -20], 'steel', { b: 0.2 }); g.block([14, 15, 4], [0, -1, Z0 + 1.6], 'steel', { b: 0.8 });
  g.block([3.4, 5, 4], [0, TOP + 2, Z1 + 8], 'slide', { b: 0.4 }); g.block([20, 5, 6], [0, TOP + 2, Z0 - 8], 'slide', { b: 0.6 }); g.turn([[3, -131], [6.6, -131], [6.8, -112]], [0, 0], 'steel', { seg: 9 }); g.block([2.5, 19, 5], [0, -34, -21], 'poly', { b: 0.4 });
  const d = 122; g.block([21, 92, 34], [0, -27 + d * AX[0] + 2.8 * AX[1], 24 + d * AX[1] - 2.8 * AX[0]], 'poly', { b: 1.6, rot: [-A, 0, 0] }); return g;
}
export function pistol() {
  const g = frame(3000); trim(g); barrel(g); const s = slide(), m = magazine(), l = far(); for (const q of [g, s, m, l]) q.fine = true;
  return { g, s, m, l, sight: SIGHT * MM, muzzle: [0, 0, -0.131], port: [0.012, 0.007, -0.018], right: [0, -0.066, 0.045], left: [0, -0.066, 0.045], cup: true, travel: 0.037, down: [0, AX[0], AX[1]] };
}
