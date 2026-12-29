// Traces the rock faces you can see at body height and writes them to shared/cliffs.js, so the canyon stops you where the rock is and not in thin air.
// It also writes down how tall everything drawn is, which is what the dragons fly over.
// Run after a bake that moves the canyon: node tools/cliffs.mjs
import { fromPlanes } from '../shared/planes.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptDecoder as D } from 'meshoptimizer';
import { colliders, ridges } from '../shared/world.js';
await D.ready;
const root = new URL('../', import.meta.url).pathname, f = readFileSync(root + 'assets/world.bin'), bin = f.buffer.slice(f.byteOffset, f.byteOffset + f.length), len = f.readUInt32LE(0), M = JSON.parse(f.subarray(4, 4 + len)), body = 4 + len;
const G = 0.1, X0 = -25, Z0 = -31, NX = 660, NZ = 620, LO = 0.7, HI = 1.7, N = NX * NZ, at = (x, z) => Math.floor((z - Z0) / G) * NX + Math.floor((x - X0) / G), pos = q => [X0 + (q % NX + 0.5) * G, Z0 + ((q / NX | 0) + 0.5) * G];
const seen = new Uint8Array(N), TC = 1.5, TN = 96, tops = new Float32Array(TN * TN).fill(-9);
for (const [n, h] of Object.entries(M.mesh)) {
  if (!/^(bunker|court|canyon|cliff|edge)/.test(n)) continue;
  const raw = new Uint8Array(bin, body + h.P[0], h.P[1]), P = h.z ? fromPlanes('P', raw, h.n, 8) : new Uint8Array(h.n * 8), ix = new Uint8Array(h.i * h.sz); if (!h.z) D.decodeVertexBuffer(P, h.n, 8, raw); D.decodeIndexBuffer(ix, h.i, h.sz, new Uint8Array(bin, body + h.I[0], h.I[1]));
  const p = new Int16Array(P.buffer), I = h.sz === 2 ? new Uint16Array(ix.buffer) : new Uint32Array(ix.buffer), v = i => [0, 1, 2].map(k => p[i * 4 + k] / 32767 * h.s + h.c[k]), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (let t = 0; t < h.i; t += 3) {
    const a = v(I[t]), b = v(I[t + 1]), c = v(I[t + 2]);
    const w = Math.min(120, Math.ceil(Math.max(dist(a, b), dist(a, c), dist(b, c)) / 0.7)); for (let i = 0; i <= w; i++) for (let j = 0; j <= w - i; j++) { const q = [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * i / w + (c[k] - a[k]) * j / w), X = Math.floor(q[0] / TC + TN / 2), Z = Math.floor(q[2] / TC + TN / 2); if (X >= 0 && Z >= 0 && X < TN && Z < TN) tops[Z * TN + X] = Math.max(tops[Z * TN + X], q[1]); }
    if (Math.min(a[1], b[1], c[1]) > HI || Math.max(a[1], b[1], c[1]) < LO) continue;
    const m = Math.min(200, Math.ceil(Math.max(dist(a, b), dist(a, c), dist(b, c)) / 0.06)); for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const q = [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * i / m + (c[k] - a[k]) * j / m); if (q[1] >= LO && q[1] <= HI && q[0] > X0 && q[0] < X0 + NX * G && q[2] > Z0 && q[2] < Z0 + NZ * G) seen[at(q[0], q[2])] = 1; }
  }
}
// Where a body could be: everything reachable from the open ground without crossing rock, walls or the core of the canyon stacks
const other = new Uint8Array(N), core = new Uint8Array(N), rock = new Uint8Array(N), stamp = (g, c, pad) => { for (let q = 0; q < N; q++) { const [x, z] = pos(q), dx = x - c.x, dz = z - c.z; if (c.cyl ? dx * dx + dz * dz < Math.max(0, c.r + pad) ** 2 : Math.abs(dx * c.c - dz * c.s) < c.hx + pad && Math.abs(dx * c.s + dz * c.c) < c.hz + pad) g[q] = 1; } };
for (const c of colliders) if (!c.cliff && !c.win && c.door === undefined && c.box === undefined && c.y0 < 1 && !ridges.some(r => r.x === c.x && r.z === c.z)) stamp(other, c, 0);
for (const r of ridges) { stamp(core, { cyl: true, ...r }, -1.3); stamp(rock, { cyl: true, ...r }, 1.2); }
const free = new Uint8Array(N), todo = [at(-14, 0), at(24, 0), at(0, 23.5)]; for (const q of todo) free[q] = 1;
while (todo.length) { const q = todo.pop(); for (const d of [1, -1, NX, -NX]) { const n = q + d; if (n < 0 || n >= N || free[n] || seen[n] || other[n] || core[n]) continue; const [x, z] = pos(n); if (Math.hypot(x, z) > 48) throw new Error(`leaked out at ${x},${z}`); free[n] = 1; todo.push(n); } }
// Walk the outline of that area with the free side on the left, keep the stretches that are rock, and straighten them
const F = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ && free[j * NX + i], next = new Map(), key = (i, j) => j * (NX + 1) + i, add = (a, b, q) => { const l = next.get(a) || []; l.push([b, q]); next.set(a, l); };
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (F(i, j)) { if (!F(i, j - 1)) add(key(i + 1, j), key(i, j), (j - 1) * NX + i); if (!F(i, j + 1)) add(key(i, j + 1), key(i + 1, j + 1), (j + 1) * NX + i); if (!F(i - 1, j)) add(key(i, j), key(i, j + 1), j * NX + i - 1); if (!F(i + 1, j)) add(key(i + 1, j + 1), key(i + 1, j), j * NX + i + 1); }
const thin = (p, tol) => { if (p.length < 3) return p; const [a, b] = [p[0], p.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; let w = 0, k = 0; p.forEach((q, i) => { const d = l < 1e-6 ? Math.hypot(q[0] - a[0], q[1] - a[1]) : Math.abs((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / l; if (d > w) { w = d; k = i; } }); return w > tol ? [...thin(p.slice(0, k + 1), tol).slice(0, -1), ...thin(p.slice(k), tol)] : [a, b]; };
const segs = [], isRock = q => rock[q] && !other[q];
while (next.size) {
  let k = next.keys().next().value; const loop = []; while (next.has(k)) { const l = next.get(k), [to, q] = l.pop(); if (!l.length) next.delete(k); loop.push([[X0 + k % (NX + 1) * G, Z0 + (k / (NX + 1) | 0) * G], isRock(q)]); k = to; }
  if (loop.length < 25) continue; const s = Math.max(0, loop.findIndex((p, i) => p[1] && !loop.at(i - 1)[1])), L = [...loop.slice(s), ...loop.slice(0, s + 1)]; let run = [];
  const flush = () => { if (run.length > 4) { const p = run.map((q, i) => { let x = 0, z = 0, n = 0; for (let d = -3; d <= 3; d++) { const r = run[i + d]; if (r) { x += r[0]; z += r[1]; n++; } } return [x / n, z / n]; }), t = thin(p, 0.09); for (let i = 1; i < t.length; i++) segs.push([...t[i - 1], ...t[i]].map(v => Math.round(v * 100) / 100)); } run = []; };
  for (const [p, ok] of L) if (ok) run.push(p); else { if (run.length) run.push(p); flush(); } flush();
}
const cells = []; for (let q = 0; q < N; q++) if (free[q]) cells.push(pos(q));
const cores = ridges.map(r => { let d = 99; for (const [x, z] of cells) d = Math.min(d, Math.hypot(x - r.x, z - r.z)); return Math.round(Math.max(0.3, Math.min(r.r, d - 0.2)) * 100) / 100; });
writeFileSync(root + 'shared/cliffs.js', `// Written by tools/cliffs.mjs from the rock you see. CLIFFS: faces as x0, z0, x1, z1 with the open side on the left. CORES: how thick each canyon stack may be behind them. TOPS: how high the drawn world reaches, one character per 1.5 m square in half metres.\nexport const CLIFFS = ${JSON.stringify(segs)};\nexport const CORES = ${JSON.stringify(cores)};\nexport const TOPS = ${JSON.stringify(String.fromCharCode(...[...tops].map(h => { const c = 40 + Math.max(0, Math.min(84, Math.ceil(h * 2))); return c === 92 ? 93 : c; })))};\n`);
console.log(segs.length, 'faces,', cores.length, 'cores');
