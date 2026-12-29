// Looks for glitches in the packed city without drawing it: node tools/zenith/leaks.mjs [gaps] [flicker] [hidden]   (all three by default)
//   gaps     what the eye would see through: rays from where people stand that pass the back of a face (the game does not draw backs),
//            or leave a closed room other than by a window or a door; with the near meshes and with the lighter far ones
//   flicker  faces lying in one another, facing the same way, painted differently
//   hidden   what a ray sees that the table of what to draw (meta.see, client/rooms.js) leaves out
// For the line of tools/zenith/*.py behind a finding, first run: python3 tools/zenith/src.py DIR, then SRC=DIR node tools/zenith/leaks.mjs
// EVERY=2 takes every second standing place (3 by default), RAYS=600 rays from each, TOP=30 lines of each list.
import { readFileSync, existsSync } from 'node:fs';
import { MeshoptDecoder as MD } from 'meshoptimizer';
import { readWorld, unpack } from '../bake/world.mjs';
import { rays, fib } from './rays.mjs';
import { paths, cellPos, zoneOf, flow, newField, solids, SPAWN, DOORS, WINDOWS, RIDES, LOW, HIGH, TOP, STREET, LOT, ROOF } from '../../shared/zenith.js';
await MD.ready;
const root = new URL('../../', import.meta.url).pathname, W = readWorld(process.env.WORLD || root + 'maps/zenith/world.bin'), meta = W.meta, chunks = meta.chunks;
const EVERY = +process.env.EVERY || 3, RAYS = +process.env.RAYS || 500, SHOW = +process.env.TOP || 25, want = process.argv.slice(2), does = k => !want.length || want.includes(k), t0 = Date.now();
const SRC = process.env.SRC && existsSync(process.env.SRC + '/src.json') ? JSON.parse(readFileSync(process.env.SRC + '/src.json')) : [];

/* ---------- the triangles, near and far ---------- */
const P = [], info = [];      // nine numbers and { chunk, layer, tint, lite (0 both, 1 only near, 2 only far), door, pane, open (a window: rays may leave by it) }
function push(q, o) { P.push(...q); info.push(o); }
// FULL=1: every triangle make.py built (SRC/zenith.tris), before the baker threw away what it believes nobody sees. A hole in the packed city that is not in this one is the baker's doing.
if (process.env.FULL) {
  const raw = readFileSync(process.env.SRC + '/zenith.tris'), hl = raw.readUInt32LE(0), H = JSON.parse(raw.subarray(4, 4 + hl)); let at = 4 + hl; const take = (T, k) => { const a = new T(raw.buffer.slice(raw.byteOffset + at, raw.byteOffset + at + H.n * k * 4)); at += H.n * k * 4; return a; };
  const V = take(Float32Array, 9); take(Float32Array, 9); take(Float32Array, 6); take(Float32Array, 3); const TI = take(Float32Array, 3), MA = take(Int32Array, 1), CK = take(Int32Array, 1);
  for (let i = 0; i < H.n; i++) { const c = H.chunks[CK[i]], d = /^door(\d+)$/.exec(c); push(V.subarray(i * 9, i * 9 + 9), { c, chunk: d ? chunks.length + +d[1] : chunks.indexOf(c), door: d ? +d[1] : -1, lite: 0, pane: c === 'panes', layer: MA[i], tint: [TI[i * 3], TI[i * 3 + 1], TI[i * 3 + 2]] }); }
} else for (const name of Object.keys(meta.mesh)) {
  if (!name.startsWith('s_')) continue; const c = name.slice(2), h = meta.mesh[name], m = unpack(W, name), d = /^door(\d+)([ab])$/.exec(c);
  let at = [0, 0, 0], chunk = chunks.indexOf(c), door = -1;
  if (d) { door = +d[1]; const D = DOORS[door], s = d[2] === 'a' ? -1 : 1; at = [D.x + (D.axis === 'x' ? s * D.w : 0), D.f, D.z + (D.axis === 'x' ? 0 : s * D.w)]; chunk = chunks.length + door; }
  if (c === 'car') at = [RIDES[0].x, RIDES[0].from[0], RIDES[0].z]; if (c === 'stage') at = [RIDES[1].x, RIDES[1].from[0], RIDES[1].z];
  const add = (ix, lite) => { for (let i = 0; i < ix.length; i += 3) { const v = [0, 1, 2].map(k => m.v[ix[i + k]]); push(v.flatMap(q => q.p.map((e, k) => e + at[k])), { c, chunk, door, lite, pane: c === 'panes', layer: v[0].layer, tint: v[0].tint }); } };
  if (h.J) { const b = new Uint8Array(h.f * h.sz); MD.decodeIndexBuffer(b, h.f, h.sz, W.body.subarray(h.J[0], h.J[0] + h.J[1])); add(m.t, 1); add(Array.from(h.sz === 2 ? new Uint16Array(b.buffer) : new Uint32Array(b.buffer)), 2); } else add(m.t, 0);
}
// The boarded windows are holes on purpose: planks and the dark behind them are the game's
for (const w of WINDOWS) { const a = [w.x - 1, w.y + .9, w.z], b = [w.x + 1, w.y + .9, w.z], C = [w.x + 1, w.y + 2.5, w.z], d = [w.x - 1, w.y + 2.5, w.z]; for (const q of [[a, b, C], [a, C, d]]) push(q.flat(), { c: 'boards', chunk: -1, door: -1, lite: 0, pane: true, layer: 0, tint: [0, 0, 0] }); }
const N = info.length, pos = Float32Array.from(P), tree = rays(pos, Array.from({ length: N }, (_, i) => i)), { lo, hi, cen } = tree, hit = { t: 0, i: -1, back: -1, bi: -1 };
// The first face the game would draw on this ray, and the first back it would have left out before it. skip(i): not there for this ray
function cast(ox, oy, oz, dx, dy, dz, max, skip) {
  let back = max, bk = -1; const h = tree.cast(ox, oy, oz, dx, dy, dz, max, (i, isBack, t) => { if (skip(i)) return false; if (isBack && !info[i].pane) { if (t < back) { back = t; bk = i; } return false; } return true; });
  hit.t = h.t; hit.i = h.i; hit.back = back < h.t - .02 ? back : -1; hit.bi = hit.back < 0 ? -1 : bk; return hit;
}

// PROBE="x,y,z,yaw,pitch": every face along one line of sight
if (process.env.PROBE) { const [x, y, z, yaw, pitch] = process.env.PROBE.split(',').map(Number), a = yaw * Math.PI / 180, b = pitch * Math.PI / 180, d = [Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)], L = []; tree.cast(x, y, z, ...d, 60, (i, back, t) => { L.push([t, i, back]); return false; }); for (const [t, i, back] of L.sort((p, q) => p[0] - q[0]).slice(0, 16)) console.log(t.toFixed(3), back ? 'back ' : 'front', info[i].c, info[i].door >= 0 ? 'door ' + info[i].door : '', 'at', [x, y, z].map((v, k) => (v + d[k] * t).toFixed(2)).join()); process.exit(); }

/* ---------- where eyes are ---------- */
// nobody stands in a shut door's own doorway, so no eye is put there
const inDoor = (x, y, z) => DOORS.some(d => !d.sw && y > d.f - .5 && y < d.f + 2.5 && Math.abs(d.axis === 'x' ? x - d.x : z - d.z) < d.w + .2 && Math.abs(d.axis === 'x' ? z - d.z : x - d.x) < .6);
// only where a player can get: from the start, or from the lift's door at the top, with every door open
const eyes = []; { const { count, walk } = paths(), can = flow(newField(), [SPAWN, { x: -1.5, y: HIGH, z: 0.5 }], solids((1 << DOORS.length) - 1, -1)); for (let i = 0; i < count; i++) { if (can[i] >= 1e8) continue; const [x, z] = cellPos(i), y = walk[i]; if (inDoor(x, y, z)) continue; for (const h of [1.6, 2.9]) eyes.push({ x: x + .013, y: y + h, z: z + .017, n: i }); } }
const zname = ['lobby', 'community', 'salon', 'garage', 'boiler', 'tunnel', 'bowery', 'street', 'lot', 'floor14', 'roof'];
// The places that are shut in: what a ray from in there may not leave, but by a pane or a boarded window
const IN = [[-22.1, -4.7, -8.56, 22.1, 4.35, 8.56], [-21.8, -9.3, -9.3, 21.2, -3.9, 9.8], [-21.4, -9.3, 9.0, 22.4, -3.9, 31.4], [13.2, -9.3, 20.2, 20.2, -1.1, 23.0],
  [-22.15, 35.7, -11.8, 0.05, 39.45, 8.56], [-.05, 35.7, -8.56, 22.15, 39.45, 11.8], [19.2, 38.9, -8.5, 22.1, 42.1, 8.5]];
const within = (x, y, z) => IN.some(b => x >= b[0] && x <= b[3] && y >= b[1] && y <= b[4] && z >= b[2] && z <= b[5]);
// Open on purpose: the hole in the lot over the Bowery, the doorway of the stair head on the roof, the lift shaft whose car fell, the broken window at the west end of the fourteenth floor
const meant = (x, y, z) => (x > -21 && x < -18 && y > 36.8 && y < 38.7 && z > 8.2 && z < 8.8) || (x > -3.1 && x < 3.5 && z > 1.1 && z < 5.6 && y > 4 && y < 36.3) || (y > -4.7 && y < -3 && x > -2.4 && x < 4.4 && z > 16.8 && z < 23.2) || (x < 19.6 && x > 18.5 && y > 39 && z > -8.4 && z < 8.4);
const src = i => {
  if (!SRC.length) return info[i].c === 'tower' || info[i].c === 'win' ? 'shell.py, tower.py or facade.mjs' : '';
  const q = info[i], p = i * 9; let best = null, bv = 1e18; for (const r of SRC) { if (cen[i * 3] < r[3] - .02 || cen[i * 3] > r[6] + .02 || cen[i * 3 + 1] < r[4] - .02 || cen[i * 3 + 1] > r[7] + .02 || cen[i * 3 + 2] < r[5] - .02 || cen[i * 3 + 2] > r[8] + .02) continue; let out = false; for (let k = 0; k < 3; k++) if (lo[i * 3 + k] < r[3 + k] - .06 || hi[i * 3 + k] > r[6 + k] + .06) out = true; if (out) continue; const v = (r[6] - r[3] + .05) * (r[7] - r[4] + .05) * (r[8] - r[5] + .05); if (v < bv) { bv = v; best = r; } } void p;
  return best ? `${best[0]} (${best[1]})` : q.c === 'tower' || q.c === 'win' ? 'facade.mjs' : '?';
};
const f2 = v => v.map(q => +q.toFixed(2)).join(',');
const look = (e, q) => { const d = [q[0] - e.x, q[1] - e.y, q[2] - e.z], l = Math.hypot(...d); return f2([e.x, e.y, e.z, Math.atan2(d[0], -d[2]) * 180 / Math.PI, Math.asin(d[1] / l) * 180 / Math.PI]); };
function rank(M, title, line) { const L = [...M.values()].sort((a, b) => b.n - a.n); console.log(`\n== ${title}: ${L.length} places ==`); for (const g of L.slice(0, SHOW)) console.log(line(g)); }

/* ---------- gaps ---------- */
if (does('gaps')) {
  for (const far of [false, true]) {
    const backs = new Map(), outs = new Map(); let n = 0;
    const note = (M, key, e, at, i) => { let g = M.get(key); if (!g) M.set(key, g = { n: 0, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], d: 1e9, i }); g.n++; for (let k = 0; k < 3; k++) { g.lo[k] = Math.min(g.lo[k], at[k]); g.hi[k] = Math.max(g.hi[k], at[k]); } const l = Math.hypot(at[0] - e.x, at[1] - e.y, at[2] - e.z); if (l < g.d && l > 1) { g.d = l; g.from = look(e, at); g.i = i; } };
    for (let w = 0; w < eyes.length; w += EVERY * 2 + (w / 2 % 2 ? -1 : 1)) {
      const e = eyes[w], z = zoneOf(e.x, e.z, e.y - 1.6), inside = within(e.x, e.y, e.z) && z !== STREET && z !== LOT && z !== ROOF;
      // the far meshes are drawn for pieces more than 9 m off (rooms.js)
      const dist = new Map(); const skip = i => { const l = info[i].lite; if (!l) return false; if (!far) return l === 2; let d = dist.get(info[i].chunk); if (d === undefined) dist.set(info[i].chunk, d = away(info[i].chunk, e)); return (d > 8) !== (l === 2); };
      // a spot inside a piece of furniture sees nothing but backs: not a place for an eye
      let buried = 0; for (let r = 0; r < 26; r++) { const h = cast(e.x, e.y, e.z, ...fib(r, 26, 1), 1.2, skip); if (h.back >= 0 && h.back < .45) buried++; } if (buried > 3) continue;
      for (let r = 0; r < RAYS; r++) {
        const d = fib(r, RAYS, w * .77), h = cast(e.x, e.y, e.z, d[0], d[1], d[2], 120, skip); n++;
        const at = t => [e.x + d[0] * t, e.y + d[1] * t, e.z + d[2] * t];
        if (h.back >= 0) { const q = info[h.bi]; if (q.c !== 'city' && q.c !== 'far') { const p = at(h.back); note(backs, q.c + ' ' + p.map(v => Math.round(v / 1.5)).join(), e, p, h.bi); } }
        if (inside) {
          const end = h.i < 0 ? 40 : Math.min(h.t, 40); if (h.i >= 0 && info[h.i].pane) continue;
          for (let t = .2; t < end - .06; t += .12) { const p = at(t); if (within(...p)) continue; if (!meant(...p) && !(h.i >= 0 && info[h.i].door >= 0 && h.t - t < .4)) { const q = at(t - .12); note(outs, q.map(v => Math.round(v / 1.5)).join(), e, q, h.i < 0 ? -1 : h.i); } break; }
        }
      }
    }
    const where = g => `${g.n} rays  at x ${g.lo[0].toFixed(2)}..${g.hi[0].toFixed(2)}  y ${g.lo[1].toFixed(2)}..${g.hi[1].toFixed(2)}  z ${g.lo[2].toFixed(2)}..${g.hi[2].toFixed(2)}  view ${g.from || '-'}`;
    console.log(`\n${far ? 'FAR (lighter) meshes' : 'NEAR meshes'}: ${n} rays`);
    rank(outs, 'out of a closed room', g => `${where(g)}  sees ${g.i < 0 ? 'sky' : info[g.i].c}`);
    rank(backs, 'through the back of a face', g => `${where(g)}  ${info[g.i].c}  ${src(g.i)}`);
  }
}
function away(c, e) { if (!away.B) { away.B = new Map(); for (let i = 0; i < N; i++) { const q = info[i].chunk; let B = away.B.get(q); if (!B) away.B.set(q, B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (let k = 0; k < 3; k++) { B[k] = Math.min(B[k], lo[i * 3 + k]); B[k + 3] = Math.max(B[k + 3], hi[i * 3 + k]); } } } let B = away.B.get(c); if (!B) return 0; let s = 0; const p = [e.x, e.y, e.z]; for (let k = 0; k < 3; k++) { const d = Math.max(B[k] - p[k], 0, p[k] - B[k + 3]); s += d * d; } return Math.sqrt(s); }

/* ---------- flicker ---------- */
if (does('flicker')) {
  const FN = new Float32Array(N * 3), D = new Float32Array(N), buckets = new Map();
  for (let i = 0; i < N; i++) {
    const q = info[i]; if (q.lite === 2 || q.pane || q.c === 'far' || q.c === 'car' || q.c === 'stage') continue; const p = i * 9, u = [0, 1, 2].map(k => pos[p + 3 + k] - pos[p + k]), v = [0, 1, 2].map(k => pos[p + 6 + k] - pos[p + k]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c); if (l < 4e-3) continue; for (let k = 0; k < 3; k++) FN[i * 3 + k] = c[k] / l;
    D[i] = FN[i * 3] * pos[p] + FN[i * 3 + 1] * pos[p + 1] + FN[i * 3 + 2] * pos[p + 2];
    const key = [0, 1, 2].map(k => Math.round(FN[i * 3 + k] * 40)).join() + '|' + Math.floor(D[i] / .02);
    let b = buckets.get(key); if (!b) buckets.set(key, b = []); b.push(i);
  }
  const clip = (A, B) => { let o = A; for (let e = 0; e < 3 && o.length; e++) { const a = B[e], b = B[(e + 1) % 3], side = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), out = []; for (let j = 0; j < o.length; j++) { const p = o[j], q = o[(j + 1) % o.length], s = side(p), t = side(q); if (s >= 0) out.push(p); if (s * t < 0) { const f = s / (s - t); out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); } } o = out; } return o; };
  const area = L => { let s = 0; for (let j = 0; j < L.length; j++) { const p = L[j], q = L[(j + 1) % L.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };
  // is this spot open to some eye? one face of a pair buried in a wall or under a floor never shows
  const shows = (p, n) => { for (let r = 0; r < 24; r++) { let d = fib(r, 24, 2); if (d[0] * n[0] + d[1] * n[1] + d[2] * n[2] < 0) d = d.map(v => -v); const h = cast(p[0] + n[0] * .008 - d[0] * .09, p[1] + n[1] * .008 - d[1] * .09, p[2] + n[2] * .008 - d[2] * .09, d[0], d[1], d[2], .7, i => info[i].lite === 2); if (h.i < 0 && h.back < 0) return true; } return false; };
  // how near an eye can come to a spot, and with it how far apart two faces must be to hold still (24 bit depth, near plane .1)
  const nearest = p => { let best = 1e9; for (let w = 0; w < eyes.length; w += 2) { const e = eyes[w], d = (e.x - p[0]) ** 2 + (e.y - p[1]) ** 2 + (e.z - p[2]) ** 2; if (d < best) best = d; } return Math.sqrt(best); };
  const found = new Map(); let pairs = 0;
  for (const [key, b] of buckets) {
    const [nk, dk] = key.split('|'), list = b.concat(buckets.get(nk + '|' + (+dk + 1)) || []); if (list.length < 2) continue;
    const n0 = b[0], nx = Math.abs(FN[n0 * 3]), ny = Math.abs(FN[n0 * 3 + 1]), nz = Math.abs(FN[n0 * 3 + 2]), a = nx > ny && nx > nz ? [2, 1] : ny > nz ? [0, 2] : [0, 1];
    const flat = list.map(i => { const q = [0, 1, 2].map(k => [pos[i * 9 + k * 3 + a[0]], pos[i * 9 + k * 3 + a[1]]]); if (area(q) < 0) q.reverse(); return { i, q, x0: Math.min(q[0][0], q[1][0], q[2][0]), x1: Math.max(q[0][0], q[1][0], q[2][0]), y0: Math.min(q[0][1], q[1][1], q[2][1]), y1: Math.max(q[0][1], q[1][1], q[2][1]) }; }).sort((p, q) => p.x0 - q.x0);
    for (let s = 0; s < flat.length; s++) for (let t = s + 1; t < flat.length && flat[t].x0 < flat[s].x1; t++) {
      const A = flat[s], B = flat[t], i = A.i, j = B.i; if (B.y0 >= A.y1 || B.y1 <= A.y0) continue; const qi = info[i], qj = info[j];
      if (qi.layer === qj.layer && Math.max(...[0, 1, 2].map(k => Math.abs(qi.tint[k] - qj.tint[k]))) < .06) continue;
      if (FN[i * 3] * FN[j * 3] + FN[i * 3 + 1] * FN[j * 3 + 1] + FN[i * 3 + 2] * FN[j * 3 + 2] < .9995) continue;
      const gap = Math.abs(FN[i * 3] * (cen[j * 3] - cen[i * 3]) + FN[i * 3 + 1] * (cen[j * 3 + 1] - cen[i * 3 + 1]) + FN[i * 3 + 2] * (cen[j * 3 + 2] - cen[i * 3 + 2])); if (gap > .006) continue;
      const o = clip(A.q, B.q); if (o.length < 3) continue; const flatness = Math.max(nx, ny, nz), S = Math.abs(area(o)) / flatness; if (S < .002) continue;
      const u = o.reduce((s, p) => [s[0] + p[0] / o.length, s[1] + p[1] / o.length], [0, 0]), at = [0, 0, 0]; at[a[0]] = u[0]; at[a[1]] = u[1]; const k = [0, 1, 2].find(k => !a.includes(k)); at[k] = (D[i] - FN[i * 3 + a[0]] * u[0] - FN[i * 3 + a[1]] * u[1]) / FN[i * 3 + k];
      const id = [qi.c, qj.c, ...at.map(v => Math.round(v / 2)), k].join(); let g = found.get(id);
      if (!g) found.set(id, g = { area: 0, gap: 9, at, i, j, k, lo: [...at], hi: [...at], n: 0, big: 0 });
      g.area += S; g.n++; g.gap = Math.min(g.gap, gap); for (let e = 0; e < 3; e++) { g.lo[e] = Math.min(g.lo[e], at[e]); g.hi[e] = Math.max(g.hi[e], at[e]); } if (S > g.big) { g.big = S; g.at = at; g.i = i; g.j = j; } pairs++;
    }
  }
  const out = [];
  for (const g of found.values()) {
    const nrm = [FN[g.i * 3], FN[g.i * 3 + 1], FN[g.i * 3 + 2]]; if (g.area < .02 || !shows(g.at, nrm)) continue; const d = nearest(g.at), need = Math.max(.0006, 2 * d * d / 1.68e6); if (g.gap > need) continue;
    out.push({ ...g, d, score: g.area / Math.max(1, d / 4) });
  }
  out.sort((a, b) => b.score - a.score); console.log(`\n== faces fighting for the same spot: ${out.length} places (${pairs} pairs of triangles before looking whether they show) ==`);
  for (const g of out.slice(0, SHOW)) console.log(`${g.area.toFixed(2)} m2  gap ${(g.gap * 1000).toFixed(1)} mm  nearest eye ${g.d.toFixed(1)} m  at ${f2(g.at)}  span ${f2(g.lo)}..${f2(g.hi)}  ${info[g.i].c} ${src(g.i)}  |  ${info[g.j].c} ${src(g.j)}`);
}

/* ---------- rooms and doors the table leaves out ---------- */
if (does('hidden')) {
  const S = meta.see, miss = new Map(); let n = 0;
  for (const open of [0, 0xffff]) for (let w = open ? 1 : 0; w < eyes.length; w += EVERY) {
    const e = eyes[w], l = S.y.filter(y => e.y >= y).length, i = Math.floor((e.x - S.x0) / S.step), j = Math.floor((e.z - S.z0) / S.step), list = S.at[l * S.w * S.h + j * S.w + i]; if (!list) continue;
    const need = []; for (const [c, ...m] of list) need[c] = m.length ? m : 1;
    // shut doors stand in the way, open ones are gone; glass is looked through
    const skip = k => info[k].lite === 2 || info[k].pane && info[k].c === 'panes' || info[k].door >= 0 && (open >> info[k].door & 1);
    let buried = 0; for (let r = 0; r < 26; r++) { const h = cast(e.x, e.y, e.z, ...fib(r, 26, 1), 1.2, skip); if (h.back >= 0 && h.back < .45) buried++; } if (buried > 3) continue;
    for (let r = 0; r < RAYS; r++) {
      const d = fib(r, RAYS, w * 1.31 + .5), h = cast(e.x, e.y, e.z, ...d, 150, skip); if (h.i < 0) continue; n++; const c = info[h.i].chunk, v = c < 0 ? 1 : need[c];
      if (v === 1 || (v && v.some(m => (open & m) === m))) continue;
      const p = [e.x + d[0] * h.t, e.y + d[1] * h.t, e.z + d[2] * h.t], key = info[h.i].c + ' ' + [e.x, e.y, e.z].map(q => Math.round(q / 6)).join() + ' ' + open; let g = miss.get(key); if (!g) miss.set(key, g = { n: 0, c: info[h.i].c, open, t: h.t, from: look(e, p), p, i: h.i }); g.n++; if (h.t < g.t) Object.assign(g, { t: h.t, from: look(e, p), p, i: h.i });
    }
  }
  rank(miss, `seen but not drawn (${n} rays)`, g => `${g.n} rays  ${g.c} from view ${g.from}  ${g.t.toFixed(1)} m off at ${f2(g.p)}  doors ${g.open ? 'open' : 'shut'}`);
}
console.log(`\n${((Date.now() - t0) / 1000).toFixed(0)} s`);
